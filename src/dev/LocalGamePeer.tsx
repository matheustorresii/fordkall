import { useEffect, useState } from 'react'
import type { Room } from 'livekit-client'
import { canPlay, colors } from '../games/viracor'
import { GAME_KINDS, type GameKind } from '../games/gameParticipation'
import type { GarticState } from '../games/partyGames'
import { useRoomSnapshot } from '../hooks/useRoomSnapshot'
import { useRoomGameParticipation } from '../hooks/useRoomGameParticipation'
import { useRoomSketch } from '../hooks/useRoomSketch'
import { GameParticipationContext } from '../components/Games/GameParticipationContext'
import { GameParticipationPanel } from '../components/Games/GameParticipationPanel'
import { RoomGameStage } from '../components/Games/RoomGameStage'
import { useRoomIto } from '../hooks/useRoomIto'
import { useRoomExplodingKiwi } from '../hooks/useRoomExplodingKiwi'
import { useRoomTruco } from '../hooks/useRoomTruco'
import { useRoomMind } from '../hooks/useRoomMind'
import { useRoomPoker } from '../hooks/useRoomPoker'
import { useRoomCoup } from '../hooks/useRoomCoup'
import { useRoomSintonia, useRoomViracor } from '../hooks/useRoomLargeGame'
import { SintoniaStage, ViracorStage } from '../components/Games/LargeGameStage'
import { useRoomOdin } from '../hooks/useRoomOdin'
import { useRoomCodenames } from '../hooks/useRoomCodenames'
import { useRoomPartyGame } from '../hooks/useRoomPartyGame'
import { ItoGameStage } from '../components/Games/ItoGameStage'
import { ExplodingKiwiStage } from '../components/Games/ExplodingKiwiStage'
import { TrucoMineiroStage } from '../components/Games/TrucoMineiroStage'
import { TheMindStage } from '../components/Games/TheMindStage'
import { PokerStage } from '../components/Games/PokerStage'
import { CoupStage } from '../components/Games/CoupStage'
import { OdinStage } from '../components/Games/OdinStage'
import { CodenamesStage } from '../components/Games/CodenamesStage'
import { GarticStage } from '../components/Games/GarticStage'
import { ImpostorStage } from '../components/Games/ImpostorStage'

// Each seat keeps its own controller and hand. Switching views never redeals.
export function LocalGamePeer({
  room,
  openGame,
  autoPlay,
  show,
  exit,
  onMatch,
}: {
  room: Room
  openGame: GameKind | null
  autoPlay: boolean
  show: boolean
  exit: () => void
  onMatch?: (started: boolean) => void
}) {
  const { participantMedia: participants, activeSpeakerIds } = useRoomSnapshot(room)
  const attendance = useRoomGameParticipation(room)
  const games = {
    ito: useRoomIto(room, attendance),
    kiwi: useRoomExplodingKiwi(room, attendance),
    truco: useRoomTruco(room, attendance),
    mind: useRoomMind(room, attendance),
    poker: useRoomPoker(room, attendance),
    coup: useRoomCoup(room, attendance),
    sintonia: useRoomSintonia(room, attendance),
    viracor: useRoomViracor(room, attendance),
    odin: useRoomOdin(room, attendance),
    codenames: useRoomCodenames(room, attendance),
    gartic: useRoomPartyGame(room, 'gartic', attendance),
    impostor: useRoomPartyGame(room, 'impostor', attendance),
  }
  const sketch = useRoomSketch(room, games.gartic.state as GarticState)
  const [panel, setPanel] = useState(false)
  const [showVideos, setShowVideos] = useState(true)
  const activeGame = GAME_KINDS.find((k) => games[k].state.gameId)
  const kind = activeGame ?? openGame
  useEffect(() => {
    onMatch?.(Boolean(activeGame))
  }, [activeGame, onMatch])
  const local = room.localParticipant.identity
  // Preview peers decide using only their own hand and public information.
  const v = games.viracor
  const s = games.sintonia
  const voted = s.state.voted.includes(local)
  const voting =
    s.state.phase === 'playing' && s.state.players.some((p) => p.identity === local && !p.away)
  useEffect(() => {
    if (!autoPlay || !voting || voted) return
    const timer = window.setTimeout(
      () => s.move({ type: 'vote', choice: Math.random() < 0.5 ? 0 : 1 }),
      800 + Math.random() * 3500,
    )
    return () => window.clearTimeout(timer)
  }, [autoPlay, voting, voted, s.state.stepId])
  useEffect(() => {
    if (!autoPlay || v.state.phase !== 'playing' || v.state.current !== local) return
    const hand = v.secret.hand
    if (hand.length !== v.state.players.find((p) => p.identity === local)?.count) return
    const timer = window.setTimeout(
      () => {
        const card = hand.find((c) => canPlay(v.state, c))
        if (!card) v.move({ type: 'draw' })
        else if (card.value === 'wild')
          v.move({
            type: 'play',
            cardId: card.id,
            color: colors[Math.floor(Math.random() * colors.length)]!,
          })
        else v.move({ type: 'play', cardId: card.id })
      },
      700 + Math.random() * 450,
    )
    return () => window.clearTimeout(timer)
  }, [autoPlay, v.state.stepId, v.state.current, v.secret.hand.length])
  if (!show || !kind) return null
  const ids = games[kind].state.players.map((p) => p.identity)
  const props = { participants, onExit: exit, onOpenGameHub: exit }
  const ui = {
    kind,
    participating: attendance.allowed(kind, local),
    count: attendance.members(kind).length,
    canStart: attendance.canStart(kind, local),
    members: participants.filter((p) => attendance.allowed(kind, p.id)),
    open: () => setPanel(true),
  }
  return (
    <div className="app-route">
      <main className="call-shell call-shell--games-open">
        <header className="call-header">
          <button
            className="call-home-button"
            type="button"
            onClick={exit}
            aria-label="Voltar ao meu lugar"
          >
            ←
          </button>
        </header>
        <GameParticipationContext.Provider value={ui}>
          {/* The primary call is in background mode while we control a different seat. */}
          <div className="call-workspace" style={{ contentVisibility: 'visible' }}>
            <RoomGameStage
              active
              activeSpeakerIds={activeSpeakerIds}
              attention={null}
              camerasVisible={showVideos}
              heardCues={new Map()}
              kind={kind}
              onCameraVisibilityChange={() => setShowVideos((v) => !v)}
              onParticipantMenu={() => setPanel(true)}
              participants={participants}
              seatedIds={ids}
            >
              {kind === 'viracor' && <ViracorStage {...props} game={games.viracor} />}
              {kind === 'sintonia' && <SintoniaStage {...props} game={games.sintonia} />}
              {kind === 'ito' && <ItoGameStage {...props} game={games.ito} />}
              {kind === 'kiwi' && <ExplodingKiwiStage {...props} game={games.kiwi} />}
              {kind === 'truco' && <TrucoMineiroStage {...props} game={games.truco} />}
              {kind === 'mind' && <TheMindStage {...props} game={games.mind} />}
              {kind === 'poker' && <PokerStage {...props} game={games.poker} />}
              {kind === 'coup' && <CoupStage {...props} game={games.coup} />}
              {kind === 'odin' && <OdinStage {...props} game={games.odin} />}
              {kind === 'codenames' && <CodenamesStage {...props} game={games.codenames} />}
              {kind === 'gartic' && <GarticStage {...props} game={games.gartic} sketch={sketch} />}
              {kind === 'impostor' && <ImpostorStage {...props} game={games.impostor} />}
            </RoomGameStage>
          </div>
          {panel && (
            <GameParticipationPanel
              kind={kind}
              participation={attendance}
              active={Boolean(activeGame)}
              activeIds={ids}
              participants={participants}
              onClose={() => setPanel(false)}
            />
          )}
        </GameParticipationContext.Provider>
      </main>
    </div>
  )
}
