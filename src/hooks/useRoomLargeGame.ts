import { useEffect, useRef } from 'react'
import type { Room } from 'livekit-client'
import * as viracor from '../games/viracor'
import * as sintonia from '../games/sintonia'
import { gameMembers, gameStartError, type RoomGameParticipation } from './useRoomGameParticipation'
import {
  useRoomGameProtocol,
  type RoomGameBaseState,
  type RoomGameProtocolContext,
} from './useRoomGameProtocol'

type State = RoomGameBaseState & { stepId: string; phase: string; turnExpiresAt: number }
type Command<M> =
  | { type: 'start' | 'reset' | 'sync'; gameId: string }
  | { type: 'expire'; gameId: string; stepId: string }
  | { type: 'move'; gameId: string; stepId: string; move: M }
type Rules<S, P, M, E> = {
  emptyState: (controller: string, revision?: number) => S
  emptyPrivate: P
  parsePrivate: (data: unknown) => P | null
  parseState: (data: unknown) => S | null
  parseMove: (data: unknown) => M | null
  parseEngine: (data: unknown) => E | null
  create: (controller: string, members: { identity: string; name: string }[]) => E
  sync: (engine: E, connected: Set<string>) => E
  expire: (engine: E) => E
  move: (engine: E, who: string, move: M) => E
}

function defineTable<S extends State, P, M, E extends { state: S; secrets: Record<string, P> }>(
  kind: 'viracor' | 'sintonia',
  rules: Rules<S, P, M, E>,
) {
  function parseCommand(value: unknown): Command<M> | null {
    if (!value || typeof value !== 'object') return null
    const c = value as Command<M>
    if (typeof c.gameId !== 'string' || c.gameId.length > 128) return null
    if (c.type === 'start' || c.type === 'reset') return { type: c.type, gameId: c.gameId }
    // Only this tab's controller can dispatch a roster update or advance a timer.
    if (
      c.type !== 'move' ||
      !c.gameId ||
      typeof c.stepId !== 'string' ||
      !c.stepId ||
      c.stepId.length > 128
    )
      return null
    const move = rules.parseMove(c.move)
    return move === null ? null : { type: 'move', gameId: c.gameId, stepId: c.stepId, move }
  }
  return function useTable(room: Room, participation: RoomGameParticipation) {
    const authority = useRef<E | null>(null)
    const local = room.localParticipant.identity
    const handleCommand = (c: Command<M>, sender: string, ctx: RoomGameProtocolContext<S, P>) => {
      const current = ctx.state
      const players = gameMembers(room, kind, participation)
      const connected = new Set(players.map((p) => p.identity))
      if (sender !== local && !room.remoteParticipants.has(sender)) return 'Você saiu da call.'
      if (c.gameId !== current.gameId) return 'A partida já mudou.'
      const save = (next: E) => {
        const engine = {
          ...next,
          state: { ...next.state, controllerIdentity: local, revision: current.revision + 1 },
        }
        if (!ctx.commit(() => engine.state)) return 'A mesa está sincronizando.'
        authority.current = engine
        ctx.replaceSecrets(engine.state.gameId, engine.secrets)
        return null
      }
      try {
        if (c.type === 'start' || c.type === 'reset') {
          const error = gameStartError(kind, sender, participation)
          if (error) return error
          if (c.type === 'reset') {
            if (!current.gameId) return null
            if (!ctx.commit(() => rules.emptyState(local))) return 'A mesa está sincronizando.'
            authority.current = null
            ctx.replaceSecrets('', {})
            return null
          }
          if (!connected.has(sender)) return 'Você está só assistindo.'
          if (current.phase !== 'lobby' && current.phase !== 'finished') return 'A partida já começou.'
          return save(
            rules.create(
              local,
              players.map((p) => ({ identity: p.identity, name: (p.name || 'Jogador').slice(0, 60) })),
            ),
          )
        }
        if (!current.gameId || current.phase === 'finished') return null
        if (!authority.current || authority.current.state.gameId !== current.gameId)
          return 'Aguardando a recuperação da partida.'
        const engine = { ...authority.current, state: current }
        if (c.type === 'sync' && sender === local) {
          const next = rules.sync(engine, connected)
          return next === engine ? null : save(next)
        }
        if (c.type !== 'expire' && c.type !== 'move') return 'Ação reservada à mesa.'
        if (c.stepId !== current.stepId) return c.type === 'expire' ? null : 'A vez já mudou.'
        if (c.type === 'expire') {
          if (sender !== local) return 'Ação reservada à mesa.'
          const next = rules.expire(engine)
          return next === engine ? null : save(next)
        }
        if (!connected.has(sender)) return 'Você está só assistindo.'
        const next = rules.move(engine, sender, c.move)
        return next === engine ? null : save(next)
      } catch (e) {
        return e instanceof Error ? e.message : 'Não foi possível jogar.'
      }
    }
    const protocol = useRoomGameProtocol<S, Command<M>, P>({
      room,
      topic: 'ford-kall.' + kind + '.v1',
      emptyState: rules.emptyState,
      parseState: rules.parseState,
      parsePrivate: rules.parsePrivate,
      emptyPrivate: rules.emptyPrivate,
      parseCommand,
      handleCommand,
      strictAuthority: true,
      captureAuthority: () => authority.current,
      restoreAuthority: (value) => {
        authority.current = rules.parseEngine(value)
      },
    })
    const { state, dispatch, isController, participantRevision } = protocol
    const { gameId, stepId, turnExpiresAt, phase } = state
    useEffect(() => {
      if (isController && gameId && phase !== 'finished') dispatch({ type: 'sync', gameId })
    }, [dispatch, isController, participantRevision, participation.state.revision, gameId, phase])
    useEffect(() => {
      if (!isController || !gameId || !turnExpiresAt || phase === 'finished') return
      // A stale timer cannot act on the next question or card, even during a takeover.
      const timer = window.setTimeout(
        () => dispatch({ type: 'expire', gameId, stepId }),
        Math.max(0, turnExpiresAt - Date.now()) + 40,
      )
      return () => window.clearTimeout(timer)
    }, [isController, dispatch, gameId, stepId, turnExpiresAt, phase])
    return {
      state,
      secret: protocol.localPrivate,
      error: protocol.error,
      clearError: protocol.clearError,
      start: () => dispatch({ type: 'start', gameId }),
      reset: () => dispatch({ type: 'reset', gameId }),
      move: (move: M) => dispatch({ type: 'move', gameId, stepId, move }),
    }
  }
}

export const useRoomViracor = defineTable<viracor.State, viracor.Secret, viracor.Move, viracor.Engine>(
  'viracor',
  viracor,
)
export const useRoomSintonia = defineTable<
  sintonia.State,
  sintonia.Secret,
  sintonia.Move,
  sintonia.Engine
>('sintonia', sintonia)
