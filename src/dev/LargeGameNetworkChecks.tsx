import { useMemo, useRef, useState } from 'react'
import type { Room } from 'livekit-client'
import { useRoomSintonia, useRoomViracor } from '../hooks/useRoomLargeGame'
import { useRoomGameParticipation } from '../hooks/useRoomGameParticipation'
import { installRecoveryPreview, roomRecoveryHub } from '../hooks/useGameRecovery'
import { createGameTestMesh } from './gameTestMesh'
import { previewCheckpointServer } from './previewCheckpointServer'

const ids = Array.from({ length: 16 }, () => crypto.randomUUID()).sort()
type Probe = {
  roster: ReturnType<typeof useRoomGameParticipation>
  cards: ReturnType<typeof useRoomViracor>
  poll: ReturnType<typeof useRoomSintonia>
}

function Player({ room, report }: { room: Room; report: (probe: Probe) => void }) {
  const roster = useRoomGameParticipation(room)
  const cards = useRoomViracor(room, roster)
  const poll = useRoomSintonia(room, roster)
  report({ roster, cards, poll })
  return null
}

export function LargeGameNetworkChecks() {
  const mesh = useMemo(() => {
    const test = createGameTestMesh('*', 16, { ids, roomName: 'QA-LARGE' })
    const rpc = previewCheckpointServer(
      { current: new Map() },
      {
        get current() {
          return Date.now()
        },
      },
      { current: false },
    )
    for (const room of test.rooms)
      installRecoveryPreview(room, rpc(room.localParticipant.identity), Date.now)
    return test
  }, [])
  const views = useRef(new Map<string, Probe>())
  const [output, setOutput] = useState<string[]>([])
  const [running, setRunning] = useState(false)
  const play = async () => {
    const view = (id: string) => views.current.get(id)!
    const host = () => view(ids[0]!)
    const players = () => ids.slice(0, 15).map(view)
    const watcher = () => view(ids[15]!)
    const all = () => ids.map(view)
    const pass = (condition: boolean, title: string) => {
      if (!condition) throw Error(title)
      setOutput((previous) => [...previous, 'PASS · ' + title])
    }
    const wait = async (test: () => boolean, label: string) => {
      const deadline = Date.now() + 10000
      while (!test()) {
        if (Date.now() > deadline)
          throw Error(
            label +
              ' · ' +
              (all()
                .flatMap((p) => [p.poll.error, p.cards.error, p.roster.error])
                .find(Boolean) || 'tempo esgotado'),
          )
        await new Promise((resolve) => setTimeout(resolve, 20))
      }
    }
    setRunning(true)
    setOutput([])
    try {
      await wait(
        () => views.current.size === 16 && mesh.rooms.every((r) => roomRecoveryHub(r).coordinator.ready),
        'Sincronização',
      )
      for (const kind of ['viracor', 'sintonia'] as const) {
        host().roster.organize(kind)
        await wait(
          () => all().every((p) => p.roster.state.games[kind].organizer === ids[0]),
          'Organização',
        )
        watcher().roster.setPlaying(kind, false)
        await wait(() => all().every((p) => p.roster.members(kind).length === 15), 'Espectador')
      }
      mesh.packets.length = 0
      host().cards.start()
      await wait(
        () =>
          all().every((p) => p.cards.state.phase === 'playing') &&
          players().every((p) => p.cards.secret.hand.length === 7),
        'Distribuição',
      )
      pass(
        new Set(players().flatMap((p) => p.cards.secret.hand.map((c) => c.id))).size === 105 &&
          !watcher().cards.secret.hand.length,
        '105 cartas únicas e espectador sem mão',
      )
      const actor = view(host().cards.state.current).cards
      actor.move({ type: 'draw' })
      actor.move({ type: 'draw' })
      await wait(
        () =>
          all().every((p) => p.cards.state.turn === 2) &&
          players().filter((p) => p.cards.secret.hand.length === 8).length === 1,
        'Compra',
      )
      await new Promise((resolve) => setTimeout(resolve, 100))
      pass(
        all().every((p) => p.cards.state.turn === 2),
        'Compra duplicada passa só uma vez',
      )
      const firstId = host().cards.state.gameId
      host().cards.reset()
      await wait(
        () => all().every((p) => !p.cards.state.gameId && !p.cards.secret.hand.length),
        'Limpeza',
      )
      host().cards.start()
      await wait(
        () => all().every((p) => p.cards.state.phase === 'playing' && p.cards.state.gameId !== firstId),
        'Nova mão',
      )
      pass(true, 'Encerramento e reinício com outro identificador')
      host().cards.reset()
      await wait(() => all().every((p) => !p.cards.state.gameId), 'Segunda limpeza')
      host().poll.start()
      await wait(() => all().every((p) => p.poll.state.phase === 'playing'), 'Início da votação')
      players()
        .slice(0, 14)
        .forEach((p, i) => p.poll.move({ type: 'vote', choice: i < 8 ? 0 : 1 }))
      await wait(() => all().every((p) => p.poll.state.voted.length === 14), 'Votos simultâneos')
      pass(
        all().every((p) => !p.poll.state.result) && watcher().poll.secret.choice === null,
        'Votos em segredo até a última confirmação',
      )
      players()[14]!.poll.move({ type: 'vote', choice: 1 })
      await wait(() => all().every((p) => p.poll.state.phase === 'reveal'), 'Revelação')
      pass(
        all().every(
          (p) =>
            p.poll.state.result?.votes[0].length === 8 &&
            p.poll.state.result?.votes[1].length === 7 &&
            p.poll.state.players.reduce((n, v) => n + v.score, 0) === 8,
        ),
        'Maioria de 8 a 7 e mesmo placar para os 16 clientes',
      )
      await wait(
        () => all().every((p) => p.poll.state.round === 2 && !p.poll.state.voted.length),
        'Próxima pergunta',
      )
      pass(
        mesh.packets.every((p) => p.message.type !== 'private' || (p.directed && p.to !== ids[15])) &&
          mesh.packets.every(
            (p) =>
              p.message.type !== 'state' ||
              !/"(secrets|hand|deck|choice)":/.test(JSON.stringify(p.message.state)),
          ),
        'Dados privados só em mensagens direcionadas a jogadores',
      )
      host().poll.reset()
      await wait(() => all().every((p) => !p.poll.state.gameId), 'Encerrar votação')
      pass(true, 'Encerramento para todos')
    } catch (e) {
      setOutput((previous) => [...previous, 'FAIL · ' + String(e)])
    } finally {
      setRunning(false)
    }
  }
  return (
    <main style={{ padding: 32 }}>
      {mesh.rooms.map((room) => (
        <Player
          key={room.localParticipant.identity}
          room={room}
          report={(probe) => views.current.set(room.localParticipant.identity, probe)}
        />
      ))}
      <button type="button" disabled={running} onClick={play}>
        Testar 15 jogadores e um espectador
      </button>
      {output.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </main>
  )
}
