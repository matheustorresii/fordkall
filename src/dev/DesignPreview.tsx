import { useEffect, useRef, useState } from 'react'
import { SocialHome } from '../components/Social/SocialHome'
import type { AccountProfile } from '../types'
import type { CallTarget } from '../types/social'
import type { GameKind } from '../games/gameParticipation'
import { CallScreen } from '../components/Call/CallScreen'
import { LocalGamePeer } from './LocalGamePeer'
import { createLocalPreviewRooms } from './localPreviewRooms'
import { normalizeProfileAppearance } from '../services/profile'
import { DirectCallOverlay } from '../components/Social/DirectCallOverlay'
import type { DirectCallsController } from '../hooks/useDirectCalls'
import type { DirectCall } from '../services/directCallsPolicy'
import { emptySocialPreferences } from '../services/socialPreferences'

const users = [
  {
    id: 'p0',
    displayName: 'Torres',
    avatarDataUrl: undefined,
    bio: 'Bora pra call.',
    appearance: normalizeProfileAppearance({
      decorationId: 'frangoelho',
      backgroundId: 'frangoelho',
      avatarFrame: 'none',
    }),
  },
  {
    id: 'p1',
    displayName: 'Kaori',
    appearance: normalizeProfileAppearance({
      decorationId: 'barbie-mermaid',
      backgroundId: 'barbie-coral',
      avatarFrame: 'none',
      nameColor: '#e8c3e0',
    }),
  },
  {
    id: 'p2',
    displayName: 'Filipe',
    appearance: normalizeProfileAppearance({
      decorationId: 'avatar-water',
      backgroundId: 'avatar-water',
      avatarFrame: 'none',
    }),
  },
  { id: 'p3', displayName: 'Kiwi', appearance: normalizeProfileAppearance({ animalIndex: 4 }) },
]
if (new URLSearchParams(location.search).get('players') === '15') {
  for (const displayName of [
    'Lia',
    'Pedro',
    'Bia',
    'Dani',
    'João',
    'Nina',
    'Bento',
    'Malu',
    'Ravi',
    'Sam',
    'Carol',
  ]) {
    users.push({
      id: 'p' + users.length,
      displayName,
      appearance: normalizeProfileAppearance({ animalIndex: users.length % 7 }),
    })
  }
}
const yesterday = new Date()
yesterday.setDate(yesterday.getDate() - 1)
const twoDaysAgo = new Date()
twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)
const messages = [
  {
    id: 'm1',
    senderId: 'p1',
    sender: users[1]!,
    body: 'Bora testar os jogos hoje à noite?',
    createdAt: twoDaysAgo.toISOString(),
  },
  {
    id: 'm2',
    senderId: 'p0',
    sender: users[0]!,
    body: 'Bora! Quero ver quem vai disfarçar melhor no Impostor 👀',
    createdAt: twoDaysAgo.toISOString(),
  },
  {
    id: 'm3',
    senderId: 'p2',
    sender: users[2]!,
    body: 'Criei uma sala. É só chegar.',
    createdAt: yesterday.toISOString(),
  },
  {
    id: 'm4',
    senderId: 'p1',
    sender: users[1]!,
    body: 'O fundo de sereia ficou lindo demais 🫧',
    createdAt: new Date().toISOString(),
  },
]
const fixture = {
  users,
  conversations: users.slice(1).map((user) => ({
    user,
    lastMessage: {
      senderId: user.id,
      body: user.id === 'p1' ? 'Bora testar os jogos hoje?' : 'Criei uma sala. É só chegar.',
      createdAt: new Date().toISOString(),
    },
    unreadCount: user.id === 'p1' ? 2 : 0,
  })),
  rooms: [
    { code: 'KIW-7204-ABC', user_ids: ['p1', 'p2'] },
    { code: 'ITO-4837-FK2', user_ids: ['p0'] },
  ],
  recentRooms: [
    { code: 'KIW-7204-ABC', is_private: false, last_joined_at: new Date().toISOString() },
    { code: 'AMG-9132-TWR', is_private: true, last_joined_at: yesterday.toISOString() },
    { code: 'GAM-2471-XP3', is_private: false, last_joined_at: twoDaysAgo.toISOString() },
  ],
  messages,
}

type PreviewCall = ReturnType<typeof createLocalPreviewRooms> & {
  code: string
  privateRoom: boolean
  target?: CallTarget
}

export const DesignPreview = () => {
  const params = new URLSearchParams(location.search)
  const [account, setAccount] = useState<AccountProfile>({
    ...users[0]!,
    email: 'preview@example.invalid',
    role: 'owner',
    status: 'active',
    createdAt: new Date().toISOString(),
  })
  const [call, setCall] = useState<PreviewCall | null>(null)
  const [inCall, setInCall] = useState(false)
  const [started, setStarted] = useState(false)
  const [openGame, setOpenGame] = useState<GameKind | null>(null)
  const [seat, setSeat] = useState(0)
  const autoPlay = users.length === 15 && !params.has('manual')
  const [microphoneError, setMicrophoneError] = useState('')
  const [socialPreferences, setSocialPreferences] = useState(emptySocialPreferences)
  const [notifications, setNotifications] = useState(false)
  const [ring, setRing] = useState<DirectCall | null>(() =>
    params.has('incoming') ? makeRing('p1', 'p0') : null,
  )
  function makeRing(from: string, to: string): DirectCall {
    return {
      id: 'preview-call',
      caller_id: from,
      recipient_id: to,
      room_code: 'PREVIEW-CALL',
      status: 'ringing',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 45000).toISOString(),
      answered_at: null,
      ended_at: null,
    }
  }
  const join = (code: string, privateRoom = false, target?: CallTarget) => {
    const me = { ...account, appearance: normalizeProfileAppearance(account.appearance) }
    const friend = users.slice(1).find((u) => u.displayName === target?.name)
    const members = params.has('solo') ? [me] : [me, ...(friend ? [friend] : users.slice(1))]
    const mesh = createLocalPreviewRooms(members)
    if (target?.microphone) void mesh.rooms[0]!.localParticipant.setMicrophoneEnabled(true)
    setCall({ ...mesh, code, privateRoom, target })
    setSeat(0)
    setOpenGame(null)
    setStarted(false)
    setInCall(true)
  }
  const opened = useRef(false)
  useEffect(() => {
    const action = params.get('game')
    if (opened.current || (action !== 'viracor' && action !== 'sintonia')) return
    opened.current = true
    join('KIW-7204-ABC', true, { action, name: 'Só mais uma' })
  }, [])
  const leave = async () => {
    setInCall(false)
    setSeat(0)
    setStarted(false)
    setCall(null)
  }
  const resume = (target?: CallTarget) => {
    setSeat(0)
    if (target) setCall((old) => (old ? { ...old, target } : null))
    setInCall(true)
  }
  const dispose = call?.dispose
  useEffect(() => () => dispose?.(), [dispose])
  const canSwitchSeats = Boolean(call && call.rooms.length > 1 && (started || openGame))
  useEffect(() => {
    if (!canSwitchSeats) setSeat(0)
    if (!call || !canSwitchSeats || !inCall) return
    const choose = (e: KeyboardEvent) => {
      if (!e.altKey || !e.code.startsWith('Digit')) return
      const index = Number(e.code.slice(5)) - 1
      if (call.rooms[index]) {
        e.preventDefault()
        setSeat(index)
      }
    }
    window.addEventListener('keydown', choose)
    return () => window.removeEventListener('keydown', choose)
  }, [canSwitchSeats, inCall, call])
  const calls: DirectCallsController = {
    incoming: ring?.recipient_id === 'p0' ? ring : null,
    outgoing: ring?.caller_id === 'p0' ? ring : null,
    latest: ring || undefined,
    calls: ring ? [ring] : [],
    people: new Map(users.map((user) => [user.id, user])),
    preferences: socialPreferences,
    busy: false,
    error: '',
    clearError: () => {},
    dial: async (user) => setRing(makeRing('p0', user.id)),
    accept: async () => {
      setRing(null)
      join('PREVIEW-CALL', true, { action: 'voice', name: 'Kaori' })
    },
    decline: async () => setRing(null),
    cancel: async () => setRing(null),
    endRoomCalls: async () => setRing(null),
    updatePreferences: async (patch) => setSocialPreferences((previous) => ({ ...previous, ...patch })),
    notifications,
    toggleNotifications: () => setNotifications((value) => !value),
    returnToCall: () => resume(),
  }
  const viewingPeer = canSwitchSeats && seat > 0
  return (
    <>
      <div className="app-routes">
        <div className={inCall ? 'app-route app-route--hidden' : 'app-route'} aria-hidden={inCall}>
          <SocialHome
            account={account}
            calls={calls}
            active={!inCall}
            activeRoomCode={call?.code ?? ''}
            activeRoomPrivate={call?.privateRoom}
            status={call ? 'connected' : 'disconnected'}
            connectionError=""
            initialRoomCode=""
            onlineUsers={users.map((u) => ({ userId: u.id, displayName: u.displayName }))}
            onJoin={async (_, code, privateRoom, target) => {
              join(code, privateRoom, target)
              return true
            }}
            onLeaveCall={leave}
            onOpenAdmin={() => {}}
            onProfileChange={async (p) => {
              const next = { ...account, ...p }
              setAccount(next)
              return next
            }}
            onReturnToCall={resume}
            onSignOut={leave}
            previewData={fixture}
          />
        </div>
        {call && (
          <>
            <div
              className={inCall && !viewingPeer ? 'app-route' : 'app-route app-route--hidden'}
              aria-hidden={!inCall || viewingPeer}
            >
              <CallScreen
                room={call.rooms[0]!}
                roomCode={call.code}
                target={call.target}
                privateRoom={call.privateRoom}
                status="connected"
                accountRole="member"
                active={inCall && !viewingPeer}
                microphoneStarting={false}
                microphoneError={microphoneError}
                onMicrophoneErrorChange={setMicrophoneError}
                onGameModeChange={setOpenGame}
                onNavigateHome={() => setInCall(false)}
                onNavigateCall={() => resume()}
                onLeave={leave}
              />
            </div>
            {call.rooms.slice(1).map((room, i) => (
              <LocalGamePeer
                key={room.localParticipant.identity}
                room={room}
                openGame={openGame}
                autoPlay={autoPlay && seat !== i + 1}
                show={inCall && seat === i + 1}
                exit={() => setSeat(0)}
                onMatch={i === 0 ? setStarted : undefined}
              />
            ))}
            {canSwitchSeats && inCall && (
              <select
                aria-label="Testar como"
                title={
                  autoPlay
                    ? 'Trocar jogador · os demais jogam automaticamente em Vira-Cor e Sintonia'
                    : 'Trocar jogador · use a lista ou Option + número'
                }
                value={seat}
                onChange={(e) => setSeat(Number(e.target.value))}
                style={{
                  position: 'fixed',
                  zIndex: 190,
                  bottom: 8,
                  left: 8,
                  fontSize: 12,
                  padding: '7px',
                  borderRadius: 10,
                  background: 'var(--surface-1)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-default)',
                  maxWidth: 'clamp(40px, calc(50vw - 154px), 155px)',
                }}
              >
                {call.rooms.map(({ localParticipant: p }, index) => (
                  <option key={p.identity} value={index}>
                    {p.name} ·{' '}
                    {autoPlay && index > 0 && (openGame === 'viracor' || openGame === 'sintonia')
                      ? 'Automático'
                      : 'Jogador ' + (index + 1)}
                  </option>
                ))}
              </select>
            )}
          </>
        )}
      </div>
      <DirectCallOverlay calls={calls} userId="p0" />
    </>
  )
}
