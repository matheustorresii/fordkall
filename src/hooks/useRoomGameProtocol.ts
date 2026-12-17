import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RoomEvent, type RemoteParticipant, type Room } from 'livekit-client'
import { recoveryEnabled, recoverableGameMembers, seedRecoveringPlayers, useGameRecovery } from './useGameRecovery'
import { shiftGameDeadlines } from '../games/recovery'

export interface RoomGameBaseState {
  gameId: string
  controllerIdentity: string
  revision: number
  players?: { identity: string }[]
}

export interface RoomGameProtocolContext<TState, TPrivate> {
  state: TState
  commit: (build: (current: TState) => TState) => boolean
  getSecrets: () => Record<string, TPrivate>
  replaceSecrets: (gameId: string, secrets: Record<string, TPrivate>) => void
  setSecret: (gameId: string, identity: string, secret: TPrivate) => void
}

interface RoomGameProtocolOptions<TState extends RoomGameBaseState, TCommand, TPrivate> {
  room: Room
  topic: string
  emptyState: (controllerIdentity: string, revision?: number) => TState
  parseState: (value: unknown) => TState | null
  parseCommand: (value: unknown) => TCommand | null
  parsePrivate: (value: unknown) => TPrivate | null
  emptyPrivate: TPrivate
  strictAuthority?: boolean
  preserveStateOnControllerChange?: boolean
  captureAuthority?: () => unknown
  restoreAuthority?: (value: unknown) => void
  handleCommand: (
    command: TCommand,
    senderIdentity: string,
    context: RoomGameProtocolContext<TState, TPrivate>,
  ) => string | null
}

export type GameSyncRequest =
  | { type: 'request' }
  | { type: 'private-request'; gameId: string; revision?: number }

type RoomGameMessage<TState, TPrivate> =
  | GameSyncRequest
  | { type: 'hello' }
  | { type: 'state'; state: TState }
  | { type: 'command'; commandId: string; command: unknown }
  | { type: 'command-result'; commandId: string; error: string }
  | { type: 'private'; gameId: string; revision?: number; data: TPrivate }

const encoder = new TextEncoder()
const decoder = new TextDecoder()
const cleanIdentity = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 128) : ''

const roomIdentities = (room: Room) => [room.localParticipant.identity, ...room.remoteParticipants.keys()].filter(Boolean)

// Only the joining client asks for a snapshot. Never relay another client's
// request: doing that for each game multiplies traffic by the size of the call.
export function useGameSync(
  room: Room,
  state: { current: RoomGameBaseState },
  controller: () => string,
  publish: (request: GameSyncRequest, identity: string) => Promise<void>,
) {
  const sync = useMemo(() => {
    const local = room.localParticipant
    let stateTimer: number | undefined
    let privateTimer: number | undefined
    const request = () => {
      let target = controller()
      // A newcomer may sort ahead of the incumbent while still in its local lobby.
      if (target === local.identity && !state.current.gameId && local.joinedAt) {
        const previous = [...room.remoteParticipants.keys()].sort()[0]
        const joined = room.remoteParticipants.get(previous)?.joinedAt
        if (joined && joined < local.joinedAt) target = previous
      }
      if (!target || target === local.identity || !room.remoteParticipants.has(target)) return
      void publish({ type: 'request' }, target).catch(() => undefined)
    }
    const gotState = () => window.clearTimeout(stateTimer)
    const gotPrivate = () => window.clearTimeout(privateTimer)
    const missingState = () => {
      gotState()
      stateTimer = window.setTimeout(request, 800)
    }
    const expectPrivate = (next: RoomGameBaseState) => {
      gotPrivate()
      if (!next.gameId || next.controllerIdentity === local.identity ||
        (next.players && !next.players.some(p => p.identity === local.identity))) return
      // A hand normally follows its public state in a separate directed packet.
      // Retry once only while waiting for this same deal and revision.
      privateTimer = window.setTimeout(() => {
        const current = state.current
        if (current.gameId !== next.gameId || current.revision !== next.revision ||
          controller() !== next.controllerIdentity) return
        void publish({ type: 'private-request', gameId: next.gameId, revision: next.revision },
          next.controllerIdentity).catch(() => undefined)
      }, 450)
    }
    const connect = () => {
      missingState()
      // A reconnect may return an unchanged snapshot but still owe us a hand.
      expectPrivate(state.current)
      request()
    }
    return { connect, gotState, missingState, expectPrivate, gotPrivate }
  }, [room, state, controller, publish])
  useEffect(() => {
    // Install the data listeners before a fast local controller can respond.
    const initial = window.setTimeout(sync.connect, 0)
    room.on(RoomEvent.Reconnected, sync.connect)
    return () => {
      window.clearTimeout(initial)
      room.off(RoomEvent.Reconnected, sync.connect)
      sync.gotState()
      sync.gotPrivate()
    }
  }, [room, sync])
  return sync
}

// A newcomer with the lowest identity initially elects itself. Before it has
// received any state, the incumbent is the lowest identity among the other peers.
export const isEstablishedGame = (room: Room, current: RoomGameBaseState, candidate: RoomGameBaseState) => {
  if (current.revision !== 0 || current.gameId || !candidate.gameId || candidate.revision < 1) return false
  const local = room.localParticipant
  const incumbent = room.remoteParticipants.get(candidate.controllerIdentity)
  return Boolean(local.joinedAt && incumbent?.joinedAt && incumbent.joinedAt < local.joinedAt &&
    current.controllerIdentity === local.identity && local.identity < incumbent.identity &&
    incumbent.identity === [...room.remoteParticipants.keys()].sort()[0])
}

export const useRoomGameProtocol = <TState extends RoomGameBaseState, TCommand, TPrivate>({
  room,
  topic,
  emptyState,
  parseState,
  parseCommand,
  parsePrivate,
  emptyPrivate,
  strictAuthority = false,
  preserveStateOnControllerChange = false,
  captureAuthority,
  restoreAuthority,
  handleCommand,
}: RoomGameProtocolOptions<TState, TCommand, TPrivate>) => {
  const [state, setState] = useState<TState>(() => {
    const initialController = roomIdentities(room).sort()[0] || room.localParticipant.identity
    return emptyState(initialController)
  })
  const [localPrivate, setLocalPrivate] = useState<TPrivate>(emptyPrivate)
  const [error, setError] = useState('')
  const [participantRevision, setParticipantRevision] = useState(0)
  const stateRef = useRef(state)
  const privateRef = useRef<{ gameId: string; values: Record<string, TPrivate> }>({ gameId: '', values: {} })
  const pendingRef = useRef(new Map<string, number>())
  const handlerRef = useRef(handleCommand)
  handlerRef.current = handleCommand
  const recoveryRef = useRef<ReturnType<typeof useGameRecovery> | null>(null)
  const wireTopic = recoveryEnabled(room) ? `${topic}.recovery.v1` : topic
  const processedCommands = useRef(new Map<string, string>())

  const applyState = useCallback((next: TState) => {
    if (next.gameId !== stateRef.current.gameId) setLocalPrivate(emptyPrivate)
    stateRef.current = next
    setState(next)
  }, [emptyPrivate])

  const publish = useCallback(async (message: RoomGameMessage<TState, TPrivate>, destinationIdentity?: string) => {
    await room.localParticipant.publishData(encoder.encode(JSON.stringify({ ...message, ...(recoveryRef.current?.enabled ? { epoch: recoveryRef.current.epoch(), clockAt: Date.now() } : {}) })), {
      reliable: true,
      topic: wireTopic,
      destinationIdentities: destinationIdentity ? [destinationIdentity] : undefined,
    })
  }, [room, wireTopic])

  const getControllerIdentity = useCallback((candidate = stateRef.current) => {
    const connected = roomIdentities(room)
    if (recoveryRef.current?.enabled) return recoveryRef.current.controller(candidate.controllerIdentity && connected.includes(candidate.controllerIdentity) ? candidate.controllerIdentity : connected.sort()[0] || room.localParticipant.identity)
    if ((candidate.gameId || preserveStateOnControllerChange) && candidate.controllerIdentity && connected.includes(candidate.controllerIdentity)) {
      return candidate.controllerIdentity
    }
    return connected.sort()[0] || room.localParticipant.identity
  }, [room, preserveStateOnControllerChange])

  const publishPrivate = useCallback((gameId: string, identity: string, data: TPrivate, revision = stateRef.current.revision) => {
    if (!identity || identity === room.localParticipant.identity) return
    void publish({ type: 'private', gameId, revision, data }, identity).catch(() => undefined)
  }, [publish, room])

  const sync = useGameSync(room, stateRef, getControllerIdentity, publish)

  const getSecrets = useCallback(() => {
    const current = stateRef.current
    return privateRef.current.gameId === current.gameId ? privateRef.current.values : {}
  }, [])

  const setSecret = useCallback((gameId: string, identity: string, secret: TPrivate) => {
    if (privateRef.current.gameId !== gameId) privateRef.current = { gameId, values: {} }
    privateRef.current = {
      gameId,
      values: { ...privateRef.current.values, [identity]: secret },
    }
    if (identity === room.localParticipant.identity) setLocalPrivate(secret)
    if (!recoveryRef.current?.enabled) publishPrivate(gameId, identity, secret)
  }, [publishPrivate, room])

  const replaceSecrets = useCallback((gameId: string, secrets: Record<string, TPrivate>) => {
    privateRef.current = { gameId, values: secrets }
    setLocalPrivate(secrets[room.localParticipant.identity] ?? emptyPrivate)
    if (!recoveryRef.current?.enabled) for (const [identity, secret] of Object.entries(secrets)) publishPrivate(gameId, identity, secret)
  }, [emptyPrivate, publishPrivate, room])

  const commit = useCallback((build: (current: TState) => TState) => {
    if (getControllerIdentity() !== room.localParticipant.identity) return false
    const current = stateRef.current
    const next = {
      ...build(current),
      controllerIdentity: room.localParticipant.identity,
      revision: current.revision + 1,
    }
    applyState(next)
    setError('')
    if (!recoveryRef.current?.enabled) void publish({ type: 'state', state: next }).catch(() => {
      setError('A sala perdeu contato com o jogo. A rodada pode demorar para sincronizar.')
    })
    return true
  }, [applyState, getControllerIdentity, publish, room])

  const sendCurrentState = useCallback((identity: string, privateOnly = false) => {
    if (!identity || identity === room.localParticipant.identity) return
    const current = stateRef.current
    if (recoveryRef.current?.enabled && recoveryRef.current.coordinator?.records.get(topic)?.revision !== current.revision) return
    if (!privateOnly) void publish({ type: 'state', state: current }, identity).catch(() => undefined)
    const data = privateRef.current.gameId === current.gameId ? privateRef.current.values[identity] : undefined
    if (current.gameId && data !== undefined) publishPrivate(current.gameId, identity, data)
  }, [publish, publishPrivate, topic, room])

  const context = useMemo<RoomGameProtocolContext<TState, TPrivate>>(() => ({
    get state() { return stateRef.current },
    commit,
    getSecrets,
    replaceSecrets,
    setSecret,
  }), [commit, getSecrets, replaceSecrets, setSecret])

  const performCommand = useCallback((command: TCommand, senderIdentity: string) =>
    handlerRef.current(command, senderIdentity, context),
  [context, commit, getSecrets, replaceSecrets, setSecret])

  const recovery = useGameRecovery(room, topic, {
    capture: () => ({ state: stateRef.current, secrets: getSecrets(), authority: captureAuthority?.() ?? null }),
    restore: (checkpoint, authoritative) => {
      const next = parseState(checkpoint.state)
      if (!next) return
      sync.gotState()
      seedRecoveringPlayers(room, next)
      applyState(next)
      if (authoritative) {
        privateRef.current = { gameId: next.gameId, values: checkpoint.secrets as Record<string, TPrivate> }
        restoreAuthority?.(checkpoint.authority)
        setLocalPrivate(privateRef.current.values[room.localParticipant.identity] ?? emptyPrivate)
      }
    },
    ownPrivate: value => {
      const parsed = parsePrivate(value)
      if (parsed !== null) {
        sync.gotPrivate()
        setLocalPrivate(parsed)
      }
    },
    committed: checkpoint => {
      const next = checkpoint.state as TState
      void publish({ type: 'state', state: next }).catch(() => {})
      // Only directed packets contain a hand. The deck/authority never enters LiveKit.
      for (const [identity, secret] of Object.entries(checkpoint.secrets)) publishPrivate(next.gameId, identity, secret as TPrivate, next.revision)
    },
  })
  recoveryRef.current = recovery
  const recoveryRoster = useRef('')
  useEffect(() => {
    if (!recovery.enabled) return
    const key = recoverableGameMembers(room).map(person => person.identity).sort().join(',')
    if (key !== recoveryRoster.current) { recoveryRoster.current = key; setParticipantRevision(value => value + 1) }
  }, [recovery.revision, room])

  const ensureController = useCallback(() => {
    if (getControllerIdentity() !== room.localParticipant.identity) return false
    if (recoveryRef.current?.enabled) return recoveryRef.current.ready()
    if (stateRef.current.controllerIdentity === room.localParticipant.identity) return true
    const wasActive = Boolean(stateRef.current.gameId)
    privateRef.current = { gameId: '', values: {} }
    setLocalPrivate(emptyPrivate)
    const next = preserveStateOnControllerChange
      ? { ...stateRef.current, controllerIdentity: room.localParticipant.identity, revision: stateRef.current.revision + 1 }
      : emptyState(room.localParticipant.identity, stateRef.current.revision + 1)
    applyState(next)
    if (wasActive) setError('Quem iniciou a partida saiu. A rodada foi encerrada.')
    void publish({ type: 'state', state: next }).catch(() => undefined)
    return true
  }, [applyState, emptyPrivate, emptyState, getControllerIdentity, publish, room, preserveStateOnControllerChange])

  const dispatch = useCallback((command: TCommand) => {
    setError('')
    const resetting = (command as { type?: string })?.type === 'reset'
    if (recoveryRef.current?.enabled && (!recoveryRef.current.ready() || recoveryRef.current.paused() && !resetting)) { setError('A mesa está aguardando reconexão. Suas cartas foram preservadas.'); return false }
    const controllerIdentity = getControllerIdentity()
    if (controllerIdentity === room.localParticipant.identity) {
      if (recoveryRef.current?.enabled) {
        void recoveryRef.current.transact(() => performCommand(command, room.localParticipant.identity), resetting).then(result => { if (result) setError(result) }).catch(() => setError('A jogada não foi confirmada. A mesa foi preservada.'))
        return true
      }
      ensureController()
      const result = performCommand(command, room.localParticipant.identity)
      if (result) setError(result)
      return !result
    }

    const commandId = crypto.randomUUID()
    // The controller persists simultaneous votes serially before acknowledging each one.
    const responseTimeout = room.remoteParticipants.size + 1 >= 10 ? 10_000 : 5_000
    const timeout = window.setTimeout(() => {
      pendingRef.current.delete(commandId)
      setError('O jogo não respondeu na sala. Tente novamente.')
    }, responseTimeout)
    pendingRef.current.set(commandId, timeout)
    void publish({ type: 'command', commandId, command }, controllerIdentity).catch(() => {
      window.clearTimeout(timeout)
      pendingRef.current.delete(commandId)
      setError('Não foi possível enviar sua ação para o jogo da sala.')
    })
    return true
  }, [ensureController, getControllerIdentity, performCommand, publish, room])

  useEffect(() => {
    const receive = async (payload: Uint8Array, participant?: RemoteParticipant, _kind?: unknown, receivedTopic?: string) => {
      if (receivedTopic !== wireTopic || !participant) return
      let message: RoomGameMessage<TState, TPrivate> & { epoch?: number; clockAt?: number }
      try { message = JSON.parse(decoder.decode(payload)) as RoomGameMessage<TState, TPrivate> } catch { return }
      if (!message || typeof message !== 'object') return

      if (message.type === 'hello' || message.type === 'request') {
        if (ensureController()) sendCurrentState(participant.identity)
        return
      }

      if (message.type === 'state') {
        if (recoveryRef.current?.enabled && !await recoveryRef.current.accepts(participant.identity, message.epoch)) return
        const candidate = parseState(recoveryRef.current?.enabled && typeof message.clockAt === 'number' ? shiftGameDeadlines(message.state, Date.now() - message.clockAt) : message.state)
        if (!candidate || participant.identity !== candidate.controllerIdentity) return
        const current = stateRef.current
        // A fresh attendance client may have joined with a lower identity. Adopt the
        // established list instead of electing itself and erasing everyone's optouts.
        const attendanceBootstrap = preserveStateOnControllerChange && current.revision === 0 &&
          (candidate.revision > 0 || candidate.revision === 0 && candidate.controllerIdentity < current.controllerIdentity)
        if (strictAuthority && participant.identity !== getControllerIdentity(current) && !attendanceBootstrap &&
          !isEstablishedGame(room, current, candidate)) return
        if (candidate.controllerIdentity === current.controllerIdentity && candidate.revision < current.revision) return
        sync.gotState()
        if (candidate.controllerIdentity === current.controllerIdentity && candidate.revision === current.revision) return
        applyState(candidate)
        sync.expectPrivate(candidate)
        return
      }

      if (message.type === 'private') {
        if (recoveryRef.current?.enabled && !await recoveryRef.current.accepts(participant.identity, message.epoch)) return
        const current = stateRef.current
        // A single game can deal many hands. Older clients omit the revision.
        if (message.revision !== undefined && message.revision !== current.revision) {
          if (message.revision > current.revision && participant.identity === getControllerIdentity()) sync.missingState()
          return
        }
        const data = parsePrivate(message.data)
        if (participant.identity !== current.controllerIdentity || message.gameId !== current.gameId || data === null) return
        sync.gotPrivate()
        if (privateRef.current.gameId !== current.gameId) privateRef.current = { gameId: current.gameId, values: {} }
        privateRef.current = { gameId: current.gameId, values: { ...privateRef.current.values, [room.localParticipant.identity]: data } }
        setLocalPrivate(data)
        return
      }

      if (message.type === 'private-request') {
        const current = stateRef.current
        if (ensureController()) sendCurrentState(participant.identity,
          message.gameId === current.gameId && message.revision === current.revision)
        return
      }

      if (message.type === 'command') {
        if (getControllerIdentity() !== room.localParticipant.identity || !ensureController()) return
        const command = parseCommand(message.command)
        const commandId = cleanIdentity(message.commandId)
        if (!command || !commandId) return
        if (recoveryRef.current?.enabled) {
          if (processedCommands.current.has(commandId)) { void publish({ type: 'command-result', commandId, error: processedCommands.current.get(commandId)! }, participant.identity); return }
          // Mark pending before awaiting persistence: duplicate reliable packets must not replay a move.
          processedCommands.current.set(commandId, 'A jogada está sendo confirmada.')
          const result = await recoveryRef.current.transact(() => performCommand(command, participant.identity), (command as { type?: string })?.type === 'reset').catch(() => 'A jogada não foi confirmada. Tente novamente.')
          processedCommands.current.set(commandId, result || '')
          if (processedCommands.current.size > 256) processedCommands.current.delete(processedCommands.current.keys().next().value!)
          void publish({ type: 'command-result', commandId, error: result || '' }, participant.identity).catch(() => {})
          return
        }
        const commandError = performCommand(command, participant.identity)
        void publish({ type: 'command-result', commandId, error: commandError ?? '' }, participant.identity).catch(() => undefined)
        return
      }

      if (message.type === 'command-result') {
        const commandId = cleanIdentity(message.commandId)
        const timeout = pendingRef.current.get(commandId)
        if (timeout === undefined || participant.identity !== getControllerIdentity()) return
        window.clearTimeout(timeout)
        pendingRef.current.delete(commandId)
        setError(typeof message.error === 'string' ? message.error.slice(0, 240) : '')
      }
    }

    const onParticipantConnected = (participant?: RemoteParticipant) => {
      setParticipantRevision((revision) => revision + 1)
      if (participant && stateRef.current.revision && ensureController()) sendCurrentState(participant.identity)
    }

    const onParticipantDisconnected = () => {
      setParticipantRevision((revision) => revision + 1)
      ensureController()
    }
    room.on(RoomEvent.DataReceived, receive)
    room.on(RoomEvent.ParticipantConnected, onParticipantConnected)
    room.on(RoomEvent.ParticipantDisconnected, onParticipantDisconnected)

    return () => {
      room.off(RoomEvent.DataReceived, receive)
      room.off(RoomEvent.ParticipantConnected, onParticipantConnected)
      room.off(RoomEvent.ParticipantDisconnected, onParticipantDisconnected)
    }
  }, [applyState, ensureController, getControllerIdentity, parseCommand, parsePrivate, parseState, publish, room, sendCurrentState, wireTopic, performCommand, strictAuthority, preserveStateOnControllerChange, sync])

  useEffect(() => () => {
    for (const timeout of pendingRef.current.values()) window.clearTimeout(timeout)
    pendingRef.current.clear()
  }, [])

  const clearError = useCallback(() => setError(''), [])
  const getState = useCallback(() => stateRef.current, [])

  return {
    state,
    localPrivate,
    error,
    participantRevision,
    clearError,
    getState,
    dispatch,
    isController: getControllerIdentity() === room.localParticipant.identity && (!recovery.enabled || !recovery.paused()),
    recovery,
    participantCount: roomIdentities(room).length,
  }
}
