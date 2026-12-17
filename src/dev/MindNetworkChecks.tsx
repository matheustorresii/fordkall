import { useMemo, useRef, useState } from 'react'
import { useRoomMind } from '../hooks/useRoomMind'
import { createGameTestMesh } from './gameTestMesh'

const pause = () => new Promise<void>((resolve) => window.setTimeout(resolve, 10))
const ids = ['p0', 'p1', 'p2', 'p3', 'p4']

export const MindNetworkChecks = () => {
  const mesh = useMemo(() => createGameTestMesh('ford-kall.the-mind.v2', ids.length), [])
  const a = useRoomMind(mesh.rooms[0]!)
  const b = useRoomMind(mesh.rooms[1]!)
  const c = useRoomMind(mesh.rooms[2]!)
  const d = useRoomMind(mesh.rooms[3]!)
  const e = useRoomMind(mesh.rooms[4]!)
  const latest = useRef([a, b, c, d, e])
  latest.current = [a, b, c, d, e]
  const [results, setResults] = useState<string[]>([])
  const [running, setRunning] = useState(false)

  const run = async () => {
    setResults([])
    setRunning(true)
    let count = ids.length
    const game = (index = 0) => latest.current[index]!
    const state = () => game().state
    const clients = () => latest.current.slice(0, count)
    const check = (ok: unknown, label: string) => {
      if (!ok) throw Error(label)
      setResults((all) => [...all, `PASS · ${label}`])
    }
    const wait = async (test: () => boolean, label: string) => {
      const deadline = Date.now() + 3000
      while (!test()) {
        if (Date.now() > deadline) throw Error(`Sem confirmação de todos os clientes em ${label}`)
        await pause()
      }
    }
    const synced = () => clients().every((client, index) => {
      const player = state().players.find((person) => person.identity === ids[index])
      return client.state.revision === state().revision && client.state.gameId === state().gameId &&
        client.hand.length === (player?.cardsRemaining ?? 0)
    })
    const update = async (action: () => void, label: string) => {
      const revision = state().revision
      action()
      await wait(() => state().revision > revision && synced(), label)
    }
    const members = (size: number) => {
      count = size
      mesh.membership(ids.slice(0, size))
    }
    const cards = () => clients().flatMap((client) => client.hand).sort((x, y) => x - y)
    const play = (card: number) => {
      const owner = clients().find((client) => client.hand.includes(card))!
      return update(() => owner.play(card), `jogada no nível ${state().level}`)
    }
    const advance = () => update(game(1).nextLevel, 'novo nível')
    const start = () => update(game(1).start, 'início')
    const reset = () => update(game(1).reset, 'encerramento')

    try {
      members(5)
      if (state().gameId) await reset()
      check(!game().start(), 'Cinco pessoas excedem o limite')
      members(1)
      check(!game().start(), 'Uma pessoa não pode iniciar sozinha')
      for (const size of [4, 3, 2]) {
        members(size)
        await start()
        const max = size === 4 ? 8 : size === 3 ? 10 : 12
        check(state().maxLevel === max && state().lives === size && !game().start(),
          `${size} pessoas começam com ${size} vidas e não podem sobrescrever a mesa`)
        check(!game().play(game(1).hand[0]!), 'Jogador não consegue usar carta alheia')
        for (let level = 1; level <= max; level++) {
          const deal = cards()
          if (deal.length !== size * level || new Set(deal).size !== deal.length ||
              clients().some((client) => client.hand.length !== level)) throw Error('Distribuição incorreta')
          if (size === 4 && level === max) {
            await play(deal.at(-1)!)
            check(clients().every(({ state }) => state.lastMistake?.lowerCards.length === 31 &&
              state.lives === 3 && state.played.length === 32), 'Descartar 31 menores custa uma única vida em todos os clientes')
          } else {
            for (const card of deal) await play(card)
          }
          if (state().played.join() !== deal.join()) throw Error('Ordem divergente no fim do nível')
          if (level < max) await advance()
        }
        check(clients().every((client) => client.state.phase === 'won'), `Vitória no nível ${max} para ${size} pessoas`)
        if (size === 4) {
          await update(() => members(3), 'saída após erro no último nível')
          check(clients().every((client) => client.state.phase === 'won'), 'Sair depois do resultado preserva a vitória')
        }
        const previous = state().gameId
        const delayedReset = game(1).reset
        await start()
        check(state().gameId !== previous && state().level === 1 && !state().played.length, 'Revanche com cartas novas')
        const rematch = state().gameId
        delayedReset()
        await wait(() => Boolean(game(1).error) || !state().gameId, 'encerramento atrasado')
        check(state().gameId === rematch, 'Encerramento atrasado não apaga a revanche')
        await reset()
        check(clients().every((client) => !client.hand.length && client.state.phase === 'lobby'), 'Encerrar limpa todas as mãos')
      }

      await start()
      const firstHand = mesh.packets.find(({ message, to }) =>
        message.type === 'private' && message.gameId === state().gameId && to === 'p1')
      await update(game().voteShuriken, 'primeiro voto')
      check(!game().voteShuriken() && state().shurikens === 1, 'Shuriken precisa de unanimidade sem voto duplicado')
      await update(game(1).voteShuriken, 'segundo voto')
      check(state().shurikens === 0 && state().phase === 'level-result', 'Shuriken retira a menor carta de cada mão')
      members(3)
      await wait(synced, 'entrada tardia')
      check(!game(2).hand.length, 'Quem chegou depois não recebeu cartas')
      game(2).nextLevel()
      await wait(() => Boolean(game(2).error) || state().level === 2, 'observador')
      check(state().level === 1, 'Espectador não avança o nível')
      await advance()
      await pause()
      if (!firstHand) throw Error('Mão inicial ausente')
      mesh.deliver('p0', 'p1', firstHand.message)
      await pause()
      check(game(1).hand.length === 2, 'Mensagem privada atrasada não restaura a mão do nível anterior')
      await play(cards().at(-1)!)
      await advance()
      check(state().lives === 1 && state().shurikens === 1, 'Segundo nível devolve um shuriken')
      await play(cards().at(-1)!)
      check(clients().every((client) => client.state.phase === 'lost'), 'Sem vidas, todos recebem a derrota')
      await start()
      check(state().lives === 3 && state().level === 1, 'Revanche após derrota inclui quem chegou depois')
      mesh.deliver('p2', 'p1', { type: 'state', state: { ...state(), controllerIdentity: 'p2', revision: state().revision + 5 } })
      await pause()
      check(synced(), 'Um jogador não substitui o controlador da partida')
      check(mesh.packets.every(({ message, directed }) => message.type !== 'private' || directed) &&
        mesh.packets.some(({ message }) => message.type === 'private'), 'Mãos enviadas apenas em mensagens individuais')
      await reset()
    } catch (error) {
      setResults((all) => [...all, `FAIL · ${error instanceof Error ? error.message : String(error)}`])
    } finally {
      setRunning(false)
    }
  }

  return <section style={{ height: '100%', overflow: 'auto', padding: 28, color: '#ddecdf', background: '#17362a' }}>
    <h1>Integração de The Mind</h1>
    <button disabled={running} onClick={() => void run()} type="button">
      {running ? 'Testando…' : 'Executar verificações de The Mind'}
    </button>
    <ol>{results.map((result, index) => <li key={index}>{result}</li>)}</ol>
  </section>
}
