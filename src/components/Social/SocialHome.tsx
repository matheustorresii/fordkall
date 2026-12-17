import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { normalizeProfileAppearance } from '../../services/profile'
import {
  describeSocialError,
  getGroups,
  createGroup,
  editGroup,
  subscribeGroups,
  clearMessageProfiles,
  getRecentDirectConversations,
  getSocialProfileCards,
  subscribeToDirectInbox,
} from '../../services/social'
import { generateRoomCode, roomCodeFromInput } from '../../services/roomInvite'
import { primeCallSounds } from '../../services/callSounds'
import { saveLocalProfile } from '../../storage/preferences'
import { useCallDirectory } from '../../hooks/useCallDirectory'
import type { AccountProfile, ConnectionStatus, LocalProfile } from '../../types'
import type {
  Group,
  CallTarget,
  SocialConversation,
  SocialPresenceEntry,
  SocialUser,
} from '../../types/social'
import type { PublicCallRoom, RecentCallRoom } from '../../services/roomDirectoryPolicy'
import { ProfileEditorModal } from '../Profile/ProfileEditorModal'
import { IconButton } from '../ui/Button'
import { DesktopUpdateControl } from '../ui/DesktopUpdateControl'
import { Icon } from '../ui/Icon'
import { Wordmark } from '../ui/BrandMark'
import { ProfileAvatar } from '../ui/ProfileAvatar'
import { SocialMessageView } from './SocialMessageView'
import { SocialPeopleView } from './SocialPeopleView'
import { SocialRoomsView } from './SocialRoomsView'
import { GroupEditor, CallCover, groupIcon } from './Groups'
import { ThemeButton } from '../ui/Theme'
import { GameModal } from '../Games/GameTable'
import { DesktopDownloads } from '../ui/DesktopDownloads'
import './SocialHome.css'
import './Turmas.css'
import type { DirectCallsController } from '../../hooks/useDirectCalls'

type JoinRequest = { code: string; target: CallTarget; privacy: boolean }
type AfterJoin = () => Promise<boolean>
type Section = 'rooms' | 'messages' | 'people'
interface SocialHomeProps {
  account: AccountProfile
  calls?: DirectCallsController
  active?: boolean
  activeRoomCode: string
  activeRoomPrivate?: boolean
  status: ConnectionStatus
  connectionError: string
  initialRoomCode: string
  onlineUsers: SocialPresenceEntry[]
  onJoin: (
    profile: LocalProfile,
    roomCode: string,
    privateRoom?: boolean,
    target?: CallTarget,
  ) => Promise<boolean>
  onLeaveCall: () => Promise<void>
  onOpenAdmin: () => void
  onProfileChange: (profile: LocalProfile) => Promise<AccountProfile>
  onReturnToCall: (target?: CallTarget) => void
  onSignOut: () => Promise<void>
  previewData?: {
    users: SocialUser[]
    conversations: SocialConversation[]
    rooms: PublicCallRoom[]
    recentRooms?: RecentCallRoom[]
    messages: import('../../types/social').SocialMessage[]
  }
}

export const SocialHome = (props: SocialHomeProps) => {
  const { account, activeRoomCode, onlineUsers, previewData } = props
  const [section, setSection] = useState<Section>('messages')
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen] = useState(Boolean(props.initialRoomCode))
  const [privateRoom, setPrivateRoom] = useState(false)
  const [code, setCode] = useState(props.initialRoomCode)
  const [peer, setPeer] = useState<SocialUser | null>(null)
  const [threadOpen, setThreadOpen] = useState(true)
  const [search, setSearch] = useState('')
  useEffect(() => {
    const wide = matchMedia('(min-width:720px)')
    const resize = () => {
      if (wide.matches) setThreadOpen(true)
    }
    wide.addEventListener('change', resize)
    return () => wide.removeEventListener('change', resize)
  }, [])
  const [groups, setGroups] = useState<Group[]>(() =>
    previewData
      ? [
          {
            name: 'Só mais uma',
            cover: 1,
            room_code: 'KIW-7204-ABC',
            owner_id: account.id,
            is_direct: false,
            live_ids: previewData.users.slice(1).map((u) => u.id),
            member_ids: previewData.users.map((u) => u.id),
          },
        ]
      : [],
  )
  const [groupCode, setGroupCode] = useState(previewData ? 'KIW-7204-ABC' : '')
  const [groupEditor, setGroupEditor] = useState<'create' | 'edit' | null>(null)
  const [groupError, setGroupError] = useState(false)
  const [liveUsers, setLiveUsers] = useState<SocialUser[]>([])
  const [switchTo, setSwitchTo] = useState<(JoinRequest & { invite?: AfterJoin }) | null>(null)
  const [dialTarget, setDialTarget] = useState<SocialUser | null>(null)
  const groupVersion = useRef(0)
  const [uiBusy, setUiBusy] = useState(false)
  const drafts = useRef(new Map<string, string>())
  const group = groups.find((g) => !g.is_direct && g.room_code === groupCode)
  const direct = peer ? groups.find((g) => g.is_direct && g.member_ids.includes(peer.id)) : undefined
  const roomName = group?.name || peer?.displayName || 'Geral'
  const missingGroup = Boolean(groupCode && !group)
  const roomForThread =
    group?.room_code || direct?.room_code || (peer || groupCode ? '' : 'FK-COMUNIDADE')
  const activeGroup = groups.find((g) => g.room_code === activeRoomCode)
  const canInviteHere = Boolean(
    dialTarget &&
      (!/^FKT-[A-F0-9]{32}$/.test(activeRoomCode) || activeGroup?.member_ids.includes(dialTarget.id)),
  )
  const dial = (user: SocialUser) => {
    if (connecting || props.calls?.busy) return
    if (activeRoomCode) setDialTarget(user)
    else void props.calls?.dial(user)
  }
  const activeHere = Boolean(activeRoomCode && activeRoomCode === roomForThread)
  const liveKey = (group || direct)?.live_ids.join(',') || ''
  useEffect(() => {
    let live = true
    const ids = liveKey ? liveKey.split(',') : []
    if (!ids.length) {
      setLiveUsers([])
      return
    }
    if (previewData) {
      setLiveUsers(previewData.users.filter((u) => ids.includes(u.id)))
      return
    }
    void getSocialProfileCards(ids)
      .then((users) => {
        if (live) setLiveUsers([...users.values()])
      })
      .catch(() => {
        if (live) setLiveUsers([])
      })
    return () => {
      live = false
    }
  }, [liveKey, previewData])
  useEffect(() => {
    if (previewData || props.active === false) return
    let stopped = false,
      pending = false
    const refresh = async () => {
      if (stopped || pending || document.hidden) return
      pending = true
      try {
        const version = groupVersion.current
        const next = await getGroups()
        if (stopped || version !== groupVersion.current) return
        setGroupError(false)
        setGroups((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
      } catch {
        if (!stopped) setGroupError(true)
      } finally {
        pending = false
      }
    }
    void refresh()
    const unsubscribe = subscribeGroups(refresh)
    const timer = setInterval(refresh, 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      stopped = true
      unsubscribe()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [account.id, previewData, props.active])
  useEffect(() => () => clearMessageProfiles(), [account.id])
  const [conversations, setConversations] = useState<SocialConversation[]>([])
  const [onlineCards, setOnlineCards] = useState<SocialUser[]>([])
  const [profileOpen, setProfileOpen] = useState(false)
  const [error, setError] = useState('')
  const [dmError, setDmError] = useState('')
  const [joining, setJoining] = useState(false)
  const [lastAttempt, setLastAttempt] = useState<JoinRequest | null>(null)
  const [dismissedConnectionError, setDismissedConnectionError] = useState('')
  const connecting = joining || props.status === 'connecting' || props.status === 'reconnecting'
  const currentUser = useMemo<SocialUser>(
    () => ({
      ...account,
      appearance: normalizeProfileAppearance(account.appearance),
    }),
    [account],
  )
  const previewDirectory = useMemo(
    () =>
      previewData
        ? {
            rooms: previewData.rooms,
            recentRooms: previewData.recentRooms || [],
          }
        : undefined,
    [previewData],
  )
  const directory = useCallDirectory(
    account.id,
    previewDirectory,
    props.active !== false && section === 'rooms',
  )
  const activeRef = useRef(props.active !== false)
  activeRef.current = props.active !== false
  const onlineIds = useMemo(() => new Set(onlineUsers.map((user) => user.userId)), [onlineUsers])
  const onlineKey = onlineUsers
    .map((user) => user.userId)
    .filter((id) => id !== account.id)
    .sort()
    .slice(0, 8)
    .join(',')
  const contacts = Array.from(
    new Map([...conversations.map((c) => c.user), ...onlineCards].map((p) => [p.id, p])).values(),
  )

  const roomLabels = new Map(
    groups.map((item) => {
      const other = item.is_direct
        ? contacts.find((user) => item.member_ids.includes(user.id))
        : undefined
      return [item.room_code, other?.displayName || item.name] as const
    }),
  )
  roomLabels.set('FK-COMUNIDADE', 'Geral')
  useEffect(() => {
    if (props.initialRoomCode) {
      setCode(props.initialRoomCode)
      if (!activeRoomCode) setJoinOpen(true)
    }
  }, [props.initialRoomCode])
  useEffect(() => {
    if (previewData) {
      setConversations(previewData.conversations)
      return
    }
    let stopped = false,
      pending = false
    const load = async () => {
      if (stopped || pending || !activeRef.current || document.hidden) return
      pending = true
      try {
        const items = await getRecentDirectConversations(account.id)
        if (!stopped) {
          setConversations(items)
          setDmError('')
        }
      } catch (cause) {
        if (!stopped) setDmError(describeSocialError(cause, 'load'))
      } finally {
        pending = false
      }
    }
    const resume = () => {
      if (document.visibilityState === 'visible') void load()
    }
    void load()
    const unsubscribe = subscribeToDirectInbox(resume)
    const timer = window.setInterval(resume, 15000)
    window.addEventListener('focus', resume)
    return () => {
      stopped = true
      unsubscribe()
      window.clearInterval(timer)
      window.removeEventListener('focus', resume)
    }
  }, [account.id, previewData, props.active])
  useEffect(() => {
    if (previewData) {
      setOnlineCards(previewData.users.filter((user) => user.id !== account.id))
      return
    }
    let stopped = false
    const ids = onlineKey ? onlineKey.split(',') : []
    if (!ids.length) {
      setOnlineCards([])
      return
    }
    void getSocialProfileCards(ids)
      .then((users) => {
        if (!stopped) setOnlineCards(ids.flatMap((id) => users.get(id) || []))
      })
      .catch(() => {
        if (!stopped) setOnlineCards([])
      })
    return () => {
      stopped = true
    }
  }, [onlineKey, previewData, account.id])

  const navigate = (next: Section) => {
    setSection(next)
    setError('')
  }
  const openConversation = (user: SocialUser | null) => {
    setPeer(user)
    setGroupCode('')
    setSearch('')
    setThreadOpen(true)
    navigate('messages')
  }
  const openGroup = (value: string) => {
    setPeer(null)
    setGroupCode(value)
    setThreadOpen(true)
    setSearch('')
    navigate('messages')
  }
  const saveGroup = async (name: string, cover: number, ids: string[]) => {
    const editing = groupEditor === 'edit' ? group : undefined
    const code =
      editing?.room_code ?? (previewData ? crypto.randomUUID() : await createGroup(name, ids, cover))
    if (editing && !previewData) await editGroup(code, cover, ids)
    const next: Group = {
      room_code: code,
      name,
      cover,
      owner_id: account.id,
      member_ids: [...new Set([...(editing?.member_ids || [account.id]), ...ids])],
      live_ids: editing?.live_ids || [],
      is_direct: false,
    }
    groupVersion.current++
    setGroups((prev) => [next, ...prev.filter((g) => g.room_code !== code)])
    openGroup(code)
  }
  const openJoin = () => {
    setError('')
    setJoinOpen(true)
  }
  const openCreate = () => {
    setError('')
    setPrivateRoom(false)
    setCreateOpen(true)
  }
  const join = async (
    value: string,
    privacy = false,
    target: CallTarget = { action: 'voice' },
    switching = false,
    invite?: AfterJoin,
  ) => {
    if (connecting) return false
    const roomCode = roomCodeFromInput(value)
    if (!roomCode) {
      setError('Digite um código de sala ou cole o link do convite.')
      return
    }
    if (!target.name && roomLabels.has(roomCode)) target = { ...target, name: roomLabels.get(roomCode) }
    if (activeRoomCode && !switching) {
      if (roomCode === activeRoomCode) {
        setJoinOpen(false)
        props.onReturnToCall(target)
        if (invite) await invite()
        return true
      }
      setSwitchTo({ code: roomCode, target, privacy, invite })
      setJoinOpen(false)
      return false
    }
    setError('')
    setJoining(true)
    setLastAttempt({ code: roomCode, privacy, target })
    setDismissedConnectionError('')
    try {
      const profile: LocalProfile = {
        displayName: account.displayName,
        avatarDataUrl: account.avatarDataUrl,
        bio: account.bio,
        appearance: account.appearance,
      }
      saveLocalProfile(profile)
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      primeCallSounds()
      if (switching) await props.onLeaveCall()
      if (await props.onJoin(profile, roomCode, privacy, target)) {
        setCreateOpen(false)
        setJoinOpen(false)
        void directory.refresh()
        if (invite) await invite()
        return true
      }
    } catch {
      setError('Não foi possível entrar na sala. Tente novamente.')
    } finally {
      setJoining(false)
    }
  }
  const launch = async (request: CallTarget, invite?: AfterJoin) => {
    if (connecting || uiBusy || missingGroup) return false
    setUiBusy(true)
    try {
      const destination =
        roomForThread ||
        (peer && !previewData
          ? await createGroup('Conversa privada', [peer.id], 0, true)
          : generateRoomCode())
      if (peer && !direct && !previewData) {
        groupVersion.current++
        setGroups((prev) =>
          prev.some((g) => g.room_code === destination)
            ? prev
            : [
                ...prev,
                {
                  room_code: destination,
                  owner_id: account.id,
                  is_direct: true,
                  member_ids: [account.id, peer.id],
                  name: roomName,
                  cover: 0,
                  live_ids: [],
                },
              ],
        )
      }
      return Boolean(
        await join(destination, Boolean(peer || group), { ...request, name: roomName }, false, invite),
      )
    } catch {
      setError('Não foi possível abrir a atividade desta conversa.')
      return false
    } finally {
      setUiBusy(false)
    }
  }
  const matches = (name: string) => name.toLowerCase().includes(search.trim().toLowerCase())
  const submitCode = (event: FormEvent) => {
    event.preventDefault()
    void join(code)
  }

  return (
    <main
      className={'home-shell turmas-home ' + (section === 'messages' && !threadOpen ? 'show-menu' : '')}
    >
      <nav className="crew-nav" aria-label="Turmas e mensagens">
        <div className="crew-brand">
          <Wordmark />
          <button aria-label="Nova conversa" title="Nova conversa" onClick={() => navigate('people')}>
            <Icon name="edit" />
          </button>
        </div>
        <label className="crew-find">
          <Icon name="search" />
          <input
            type="search"
            aria-label="Buscar no Ford Kall"
            placeholder="Buscar no Ford Kall"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="crew-scroll">
          <div className="crew-label">
            Turmas
            <button
              aria-label="Criar turma"
              title="Criar turma"
              onClick={() => setGroupEditor('create')}
            >
              <Icon name="plus" />
            </button>
          </div>
          {groups
            .filter((g) => !g.is_direct && matches(g.name))
            .map((g) => (
              <button
                key={g.room_code}
                className="crew-link"
                aria-current={section === 'messages' && groupCode === g.room_code ? 'page' : undefined}
                onClick={() => openGroup(g.room_code)}
              >
                <img src={groupIcon(g.cover)} alt="" />
                <span>{g.name}</span>
                {(g.live_ids.length > 0 || g.room_code === activeRoomCode) && <Icon name="headphones" />}
              </button>
            ))}
          {matches('Geral') && (
            <button
              className="crew-link"
              aria-current={section === 'messages' && !peer && !groupCode ? 'page' : undefined}
              onClick={() => openConversation(null)}
            >
              <img src="./turmas/figura-14.webp" alt="" />
              <span>Geral</span>
            </button>
          )}
          {dmError && <small role="status">{dmError}</small>}
          {groupError && <small role="status">Turmas indisponíveis. Tentando reconectar…</small>}
          {!groups.some((g) => !g.is_direct) && (
            <button className="crew-new" onClick={() => setGroupEditor('create')}>
              <Icon name="plus" />
              Criar uma turma
            </button>
          )}
          <div className="crew-label">
            Mensagens
            <button aria-label="Buscar pessoas" onClick={() => navigate('people')}>
              <Icon name="plus" />
            </button>
          </div>
          {contacts
            .filter((u) => matches(u.displayName))
            .map((user) => {
              const unread = conversations.find((c) => c.user.id === user.id)?.unreadCount
              return (
                <button
                  className="crew-link"
                  key={user.id}
                  aria-current={section === 'messages' && peer?.id === user.id ? 'page' : undefined}
                  onClick={() => openConversation(user)}
                >
                  <span className={'contact-avatar ' + (onlineIds.has(user.id) ? 'online' : '')}>
                    <ProfileAvatar {...user} name={user.displayName} />
                  </span>
                  <span>{user.displayName}</span>
                  {!!unread && <b>{Math.min(99, unread)}</b>}
                </button>
              )
            })}
          {(!contacts.length || search) && (
            <button className="crew-new" onClick={() => navigate('people')}>
              Procurar na comunidade <Icon name="chevron" />
            </button>
          )}
        </div>
        <button
          className="crew-link"
          aria-current={section === 'people' ? 'page' : undefined}
          onClick={() => navigate('people')}
        >
          <Icon name="users" />
          <span>Pessoas</span>
        </button>
        <button
          className="crew-link"
          aria-current={section === 'rooms' ? 'page' : undefined}
          onClick={() => navigate('rooms')}
        >
          <Icon name="headphones" />
          <span>Calls públicas e códigos</span>
        </button>
        <div className="crew-account">
          <button
            className="crew-profile"
            aria-label="Editar meu perfil"
            onClick={() => setProfileOpen(true)}
          >
            <ProfileAvatar {...account} name={account.displayName} />
            <span>
              <strong>{account.displayName}</strong>
              <small>{props.calls?.preferences.do_not_disturb ? 'Não perturbe' : 'Online'}</small>
            </span>
          </button>
          <ThemeButton />
          <details className="home-more">
            <summary aria-label="Mais opções">
              <Icon name="more" />
            </summary>
            <div className="home-more__menu">
              {props.calls && (
                <>
                  <button
                    type="button"
                    className={props.calls.preferences.do_not_disturb ? 'is-dnd' : ''}
                    aria-pressed={props.calls.preferences.do_not_disturb}
                    onClick={() =>
                      void props.calls?.updatePreferences({
                        do_not_disturb: !props.calls.preferences.do_not_disturb,
                      })
                    }
                  >
                    <Icon name="moon" /> Não perturbe{' '}
                    {props.calls.preferences.do_not_disturb ? '· ligado' : ''}
                  </button>
                  <button
                    type="button"
                    title="Alertas de chamadas enquanto o app estiver aberto, inclusive em segundo plano"
                    aria-pressed={props.calls.notifications}
                    onClick={props.calls.toggleNotifications}
                  >
                    <Icon name="bell" />{' '}
                    {props.calls.notifications ? 'Desativar notificações' : 'Ativar notificações'}
                  </button>
                </>
              )}
              <DesktopDownloads />
              <DesktopUpdateControl variant="lobby" />
              {(account.role === 'owner' || account.role === 'admin') && (
                <button type="button" onClick={props.onOpenAdmin}>
                  <Icon name="controls" />
                  Administração
                </button>
              )}
              <button type="button" onClick={() => void props.onSignOut()}>
                <Icon name="leave" />
                Sair da conta
              </button>
            </div>
          </details>
        </div>
      </nav>
      <div className="crew-main">
        {(error || (props.connectionError && props.connectionError !== dismissedConnectionError)) &&
          !createOpen &&
          !joinOpen && (
            <div className="home-error" role="alert">
              <span>{error || props.connectionError}</span>
              {!activeRoomCode && lastAttempt && (
                <button
                  type="button"
                  onClick={() => void join(lastAttempt.code, lastAttempt.privacy, lastAttempt.target)}
                  disabled={connecting}
                >
                  Entrar novamente
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => {
                  setError('')
                  setDismissedConnectionError(props.connectionError)
                }}
              >
                <Icon name="x" />
              </button>
            </div>
          )}

        {section === 'messages' ? (
          threadOpen &&
          (missingGroup ? (
            <section className="crew-empty" role="status">
              <p>Esta turma está indisponível. Seu rascunho foi preservado.</p>
              <button className="crew-soft" onClick={() => setThreadOpen(false)}>
                Todas as conversas
              </button>
            </section>
          ) : (
            <SocialMessageView
              key={groupCode || peer?.id || 'general'}
              currentUser={currentUser}
              peer={peer ?? undefined}
              group={group}
              drafts={drafts.current}
              active={
                props.active !== false &&
                threadOpen &&
                !profileOpen &&
                !groupEditor &&
                !switchTo &&
                !dialTarget
              }
              busy={connecting || uiBusy}
              online={peer ? Number(onlineIds.has(peer.id)) : onlineUsers.length}
              onBack={() => setThreadOpen(false)}
              previewMessages={
                previewData &&
                (peer
                  ? previewData.messages.filter((m) => [account.id, peer.id].includes(m.senderId))
                  : groupCode === 'KIW-7204-ABC'
                    ? previewData.messages
                    : [])
              }
              onManage={group ? () => setGroupEditor('edit') : undefined}
              onLaunch={launch}
              onCall={props.calls && peer ? () => dial(peer) : undefined}
              connected={activeHere}
              hero={
                !peer || direct?.live_ids.length || activeHere ? (
                  <CallCover
                    group={group || direct}
                    users={liveUsers}
                    busy={connecting || uiBusy}
                    connected={activeHere}
                    onEdit={group?.owner_id === account.id ? () => setGroupEditor('edit') : undefined}
                    onEnter={(microphone) => {
                      void launch({ action: 'voice', microphone })
                    }}
                  />
                ) : null
              }
            />
          ))
        ) : (
          <section className="crew-directory">
            <div className="crew-directory-nav">
              <button
                onClick={() => {
                  setThreadOpen(matchMedia('(min-width:720px)').matches)
                  navigate('messages')
                }}
              >
                <Icon name="chevron" />
                Conversas
              </button>
              <ThemeButton />
            </div>
            {section === 'rooms' ? (
              <SocialRoomsView
                {...directory}
                roomLabels={roomLabels}
                activeRoomCode={activeRoomCode}
                connecting={connecting}
                onlineUsers={onlineUsers}
                previewUsers={previewData?.users}
                onCreateRoom={openCreate}
                onJoinByCode={openJoin}
                onJoinRoom={(value) => void join(value)}
                favorites={props.calls?.preferences.favorite_rooms}
                onFavorite={(code) =>
                  props.calls?.updatePreferences({
                    favorite_rooms: props.calls.preferences.favorite_rooms.includes(code)
                      ? props.calls.preferences.favorite_rooms.filter((value) => value !== code)
                      : [...props.calls.preferences.favorite_rooms, code].slice(-30),
                  })
                }
              />
            ) : (
              <SocialPeopleView
                currentUserId={account.id}
                onMessage={openConversation}
                onlineUsers={onlineUsers}
                previewUsers={previewData?.users}
                onCall={props.calls ? dial : undefined}
                favorites={props.calls?.preferences.favorite_users}
                onFavorite={(user) =>
                  props.calls?.updatePreferences({
                    favorite_users: props.calls.preferences.favorite_users.includes(user.id)
                      ? props.calls.preferences.favorite_users.filter((value) => value !== user.id)
                      : [...props.calls.preferences.favorite_users, user.id].slice(-30),
                  })
                }
              />
            )}
          </section>
        )}
      </div>
      {activeRoomCode && (
        <aside className="crew-connected" aria-label="Sua call em andamento">
          <button type="button" onClick={() => props.onReturnToCall()}>
            <Icon name="headphones" />
            <span>
              {props.status === 'reconnecting' ? 'Reconectando…' : 'Voltar à call'} ·{' '}
              {roomLabels.get(activeRoomCode) || (props.activeRoomPrivate ? 'Privada' : activeRoomCode)}
            </span>
          </button>
          <div id="home-media-controls" />
          <IconButton
            aria-label="Desconectar da call"
            variant="danger"
            type="button"
            onClick={() => void props.onLeaveCall()}
          >
            <Icon name="leave" />
          </IconButton>
        </aside>
      )}
      {dialTarget && activeRoomCode && (
        <GameModal
          title={'Ligar para ' + dialTarget.displayName + '?'}
          className="home-dialog"
          detail="Você já está em uma call. Para falar em particular, saia dela e inicie uma chamada privada."
          onClose={() => setDialTarget(null)}
        >
          <div className="group-form">
            {canInviteHere && (
              <button
                className="crew-primary"
                onClick={() => {
                  setDialTarget(null)
                  void props.calls?.dial(dialTarget)
                }}
              >
                Convidar para a call atual
              </button>
            )}
            {!activeGroup?.is_direct || !canInviteHere ? (
              <button
                className="crew-soft"
                onClick={() => {
                  setDialTarget(null)
                  void props.calls?.dial(dialTarget, props.onLeaveCall)
                }}
              >
                Sair e ligar em particular
              </button>
            ) : null}
            <button className="crew-soft" onClick={() => setDialTarget(null)}>
              Cancelar
            </button>
          </div>
        </GameModal>
      )}
      {groupEditor && (groupEditor === 'create' || group) && (
        <GroupEditor
          me={account.id}
          group={groupEditor === 'edit' ? group : undefined}
          preview={previewData?.users}
          onSave={saveGroup}
          onClose={() => setGroupEditor(null)}
        />
      )}
      {switchTo && (
        <GameModal
          title="Trocar de call?"
          className="home-dialog"
          detail="Você vai sair da call atual, incluindo a mesa e o que estiver compartilhando, antes de entrar na outra."
          onClose={() => setSwitchTo(null)}
        >
          <div className="group-form">
            <button
              className="crew-primary"
              onClick={() => {
                setSwitchTo(null)
                void join(switchTo.code, switchTo.privacy, switchTo.target, true, switchTo.invite)
              }}
            >
              Sair e entrar em {switchTo.target.name || 'outra call'}
            </button>
            <button className="crew-soft" onClick={() => setSwitchTo(null)}>
              Continuar aqui
            </button>
          </div>
        </GameModal>
      )}
      {profileOpen && (
        <ProfileEditorModal
          profile={account}
          onClose={() => setProfileOpen(false)}
          onSave={async (profile) => {
            await props.onProfileChange(profile)
          }}
        />
      )}
      {joinOpen && (
        <GameModal
          className="home-dialog"
          title="Entrar com código"
          detail="Cole o link ou o código de uma sala pública ou privada."
          onClose={() => setJoinOpen(false)}
        >
          <form className="home-room-form" onSubmit={submitCode}>
            <label htmlFor="home-room-code">Código ou link da sala</label>
            <input
              id="home-room-code"
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={240}
              placeholder="KIW-7294-ABC"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <p>
              <Icon name="lock" />
              Salas privadas não aparecem na lista pública. Você precisa receber o código de alguém.
            </p>
            {(error || props.connectionError) && (
              <p className="home-form-error" role="alert">
                {error || props.connectionError}
              </p>
            )}
            <button className="home-button home-button--primary" type="submit" disabled={connecting}>
              {connecting ? 'Conectando…' : 'Entrar na sala'}
              <Icon name="chevron" />
            </button>
          </form>
        </GameModal>
      )}
      {createOpen && (
        <GameModal
          className="home-dialog"
          title="Criar sala"
          detail="Escolha quem pode encontrar sua call."
          onClose={() => setCreateOpen(false)}
        >
          <form
            className="home-room-form"
            onSubmit={(event) => {
              event.preventDefault()
              void join(generateRoomCode(), privateRoom)
            }}
          >
            <fieldset className="home-privacy-options">
              <legend>Visibilidade da sala</legend>
              {[false, true].map((privacy) => (
                <label key={String(privacy)} className={privateRoom === privacy ? 'is-selected' : ''}>
                  <input
                    type="radio"
                    name="room-visibility"
                    checked={privateRoom === privacy}
                    onChange={() => setPrivateRoom(privacy)}
                  />
                  <Icon name={privacy ? 'lock' : 'users'} />
                  <span>
                    <strong>{privacy ? 'Privada' : 'Pública'}</strong>
                    <small>
                      {privacy
                        ? 'Só entra quem receber o código ou link.'
                        : 'Todas as pessoas do Ford Kall podem encontrar e entrar.'}
                    </small>
                  </span>
                </label>
              ))}
            </fieldset>
            <p>
              O código é curto e gerado automaticamente.{' '}
              {privateRoom
                ? 'Não será divulgado na lista pública.'
                : 'A sala aparece enquanto houver pessoas conectadas.'}
            </p>
            {(error || props.connectionError) && (
              <p className="home-form-error" role="alert">
                {error || props.connectionError}
              </p>
            )}
            {activeRoomCode && <p>Você já está em uma call. Desconecte antes de criar outra.</p>}
            <button
              className="home-button home-button--primary"
              type="submit"
              disabled={connecting || Boolean(activeRoomCode)}
            >
              {connecting ? 'Criando…' : `Criar sala ${privateRoom ? 'privada' : 'pública'}`}
              <Icon name="plus" />
            </button>
          </form>
        </GameModal>
      )}
    </main>
  )
}
