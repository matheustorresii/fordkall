import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { chatDayKey, chatDayLabel } from '../../services/chatDates'
import {
  describeSocialError,
  getHearts,
  reactHeart,
  getCommunityMessages,
  getDirectMessages,
  markDirectMessagesRead,
  getGroupMessages,
  sendCommunityMessage,
  sendDirectMessage,
  sendGroupMessage,
  subscribeToCommunityMessages,
  subscribeToDirectMessages,
  subscribeGroupMessages,
} from '../../services/social'
import type { SocialMessage, SocialUser, Activity, Group, CallTarget } from '../../types/social'
import { GAME_KINDS, GAME_LIMITS, type GameKind } from '../../games/gameParticipation'
import { ThemeButton } from '../ui/Theme'
import { Icon } from '../ui/Icon'
import { ProfileAvatar } from '../ui/ProfileAvatar'
import { ProfileName } from '../Profile/ProfileName'
import { GameModal } from '../Games/GameTable'
import { GameCover } from '../Games/GameCover'
import { groupIcon } from './Groups'

const clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const isGame = (activity: Activity): activity is GameKind => GAME_KINDS.includes(activity as GameKind)
const activityName = (activity: Activity) =>
  isGame(activity)
    ? GAME_LIMITS[activity].name
    : { music: 'Música', watch: 'Transmissão', voice: 'Call' }[activity]
function merge(current: SocialMessage[], items: SocialMessage[]) {
  const ids = new Set(current.map((item) => item.id))
  const incoming = items.filter((item) => !ids.has(item.id))
  if (!incoming.length) return current
  return current
    .concat(incoming)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-300)
}

export function SocialMessageView({
  currentUser,
  group,
  peer,
  online,
  previewMessages,
  hero,
  busy,
  active,
  connected,
  onLaunch,
  onManage,
  onBack,
  onCall,
  drafts,
}: {
  currentUser: SocialUser
  group?: Group
  peer?: SocialUser
  online: number
  previewMessages?: SocialMessage[]
  hero?: ReactNode
  busy: boolean
  active: boolean
  connected: boolean
  onLaunch: (target: CallTarget, invite?: () => Promise<boolean>) => Promise<boolean>
  onManage?: () => void
  onBack: () => void
  onCall?: () => void
  drafts: Map<string, string>
}) {
  const id = currentUser.id,
    code = group?.room_code,
    other = peer?.id
  const mode = code ? 'group' : other ? 'direct' : 'community'
  const key = code || other || 'community'
  const name = group?.name || peer?.displayName || 'Geral'
  const [messages, setMessages] = useState<SocialMessage[]>(previewMessages || [])
  const [hearts, setHearts] = useState<{ message_id: string; user_id: string }[]>([])
  const [draft, setDraft] = useState(drafts.get(key) || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!previewMessages)
  const [sending, setSending] = useState(false)
  const [search, setSearch] = useState<string | null>(null)
  const [chooser, choose] = useState<Activity | 'games' | 'share' | null>(null)
  const [filter, setFilter] = useState('')
  const [emoji, setEmoji] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  const rendered = useRef(messages)
  rendered.current = messages
  const first = useRef(true)
  const preview = Boolean(previewMessages)
  const updateDraft = (v: string) => {
    setDraft(v)
    if (v) drafts.set(key, v)
    else drafts.delete(key)
  }
  useEffect(() => {
    if (preview || !active) return
    let stopped = false,
      fetching = false
    let lastSync: string | undefined
    let fullSyncAt = 0
    const add = (message: SocialMessage) => {
      if (!stopped) setMessages((prev) => merge(prev, [message]))
    }
    const load = async () => {
      if (fetching || document.hidden || stopped) return
      fetching = true
      try {
        // Advance only from a database response. A realtime event can arrive out of order.
        const since = Date.now() < fullSyncAt ? lastSync : undefined
        const batch = await (code
          ? getGroupMessages(code, since)
          : other
            ? getDirectMessages(id, other, since)
            : getCommunityMessages(since))
        if (stopped) return
        if (!since) fullSyncAt = Date.now() + 90000
        lastSync = batch.at(-1)?.createdAt ?? lastSync
        setMessages((prev) => merge(prev, batch))
        const recent = merge(rendered.current, batch).slice(-100)
        const rows = await getHearts(recent.map((x) => x.id))
        if (!stopped) setHearts(rows)
      } catch (e) {
        if (!stopped && first.current) setError(describeSocialError(e, 'load'))
      } finally {
        fetching = false
        if (!stopped) setLoading(false)
      }
    }
    const unsubscribe = code
      ? subscribeGroupMessages(code, add)
      : other
        ? subscribeToDirectMessages(id, other, add)
        : subscribeToCommunityMessages(add)
    void load()
    const timer = setInterval(load, 8000)
    document.addEventListener('visibilitychange', load)
    window.addEventListener('focus', load)
    return () => {
      stopped = true
      unsubscribe()
      clearInterval(timer)
      window.removeEventListener('focus', load)
      document.removeEventListener('visibilitychange', load)
    }
  }, [id, code, other, preview, active])
  useEffect(() => {
    const el = list.current
    if (!el || loading || !active) return
    if (following.current && !(first.current && messages.length <= 3)) el.scrollTop = el.scrollHeight
    first.current = false
  }, [messages.at(-1)?.id, loading, active])
  // A message can arrive while its conversation is mounted behind a call.
  // Confirm just the visible incoming IDs, never every unread row of the pair.
  useEffect(() => {
    const root = list.current
    if (!other || !active || preview || !root || loading || chooser) return
    const visible = new Set<string>()
    let stopped = false,
      writing = false,
      timer = 0
    const schedule = () => {
      window.clearTimeout(timer)
      if (visible.size && !writing && !stopped) timer = window.setTimeout(flush, 300)
    }
    async function flush() {
      if (
        stopped ||
        writing ||
        !other ||
        !visible.size ||
        document.hidden ||
        !document.hasFocus() ||
        document.querySelector('dialog[open]') ||
        root?.closest('[aria-hidden="true"]')
      )
        return
      const ids = [...visible].slice(0, 100)
      writing = true
      try {
        await markDirectMessagesRead(id, other, ids)
        if (stopped) return
        ids.forEach((key) => visible.delete(key))
        const readAt = new Date().toISOString()
        setMessages((prev) => prev.map((m) => (ids.includes(m.id) ? { ...m, readAt } : m)))
      } catch {
        if (!stopped) timer = window.setTimeout(flush, 8000)
      } finally {
        writing = false
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const messageId = entry.target.getAttribute('data-unread')
          if (!messageId) continue
          if (entry.isIntersecting && entry.intersectionRatio >= 0.1) visible.add(messageId)
          else visible.delete(messageId)
        }
        schedule()
      },
      { root, threshold: 0.1 },
    )
    root.querySelectorAll('[data-unread]').forEach((node) => observer.observe(node))
    window.addEventListener('focus', schedule)
    document.addEventListener('visibilitychange', schedule)
    document.addEventListener('close', schedule, true)
    return () => {
      stopped = true
      observer.disconnect()
      window.clearTimeout(timer)
      window.removeEventListener('focus', schedule)
      document.removeEventListener('visibilitychange', schedule)
      document.removeEventListener('close', schedule, true)
    }
  }, [id, other, active, preview, loading, chooser, messages, search])
  const send = async (body: string, activity?: Activity) => {
    if (sending || !body.trim()) return false
    setSending(true)
    setError('')
    try {
      const message: SocialMessage = preview
        ? {
            id: crypto.randomUUID(),
            senderId: id,
            sender: currentUser,
            body,
            activity,
            createdAt: new Date().toISOString(),
          }
        : await (code
            ? sendGroupMessage(code, id, body, activity)
            : other
              ? sendDirectMessage(id, other, body, activity)
              : sendCommunityMessage(id, body, activity))
      following.current = true
      setMessages((prev) => merge(prev, [message]))
      if (!activity) updateDraft('')
      setEmoji(false)
      return true
    } catch (e) {
      setError(describeSocialError(e, 'send'))
      return false
    } finally {
      setSending(false)
    }
  }
  async function react(messageId: string, mine: boolean) {
    try {
      if (!preview) await reactHeart(mode, messageId, id, mine)
      setHearts((prev) =>
        mine
          ? prev.filter((row) => row.message_id !== messageId || row.user_id !== id)
          : prev.concat({ message_id: messageId, user_id: id }),
      )
    } catch {
      setError('Não foi possível atualizar a reação.')
    }
  }
  const launch = async (invite: boolean) => {
    if (!chooser || chooser === 'games') return
    choose(null)
    const sendInvite = () => {
      const activity = chooser === 'share' ? 'watch' : chooser
      const body = isGame(activity)
        ? 'Bora jogar ' + activityName(activity) + '?'
        : activity === 'watch'
          ? 'Estou compartilhando minha tela. Vem assistir?'
          : activity === 'music'
            ? 'Vamos ouvir música juntos?'
            : 'Vem pra call?'
      return send(body, activity)
    }
    if (chooser === 'share') {
      await onLaunch({ action: 'share', onShareStarted: invite ? sendInvite : undefined })
    } else {
      await onLaunch({ action: chooser }, invite ? sendInvite : undefined)
    }
  }
  const shown = search
    ? messages.filter((m) =>
        (m.sender.displayName + ' ' + m.body).toLowerCase().includes(search.toLowerCase()),
      )
    : messages
  return (
    <section className="crew-thread" aria-label={'Conversa · ' + name}>
      <header className="crew-header">
        <button className="crew-back" aria-label="Todas as conversas" onClick={onBack}>
          <Icon name="chevron" />
        </button>
        <button className="crew-heading" disabled={!onManage} onClick={onManage}>
          {peer ? (
            <ProfileAvatar {...peer} name={peer.displayName} />
          ) : (
            <img alt="" src={group ? groupIcon(group.cover) : './turmas/figura-14.webp'} />
          )}
          <span>
            <strong>{name}</strong>
            <small>
              {group ? (
                <>
                  <Icon name="lock" /> {group.member_ids.length} pessoas
                </>
              ) : peer ? (
                online ? (
                  'Online agora'
                ) : (
                  'Mensagem direta'
                )
              ) : (
                online + ' online · Comunidade'
              )}
            </small>
          </span>
        </button>
        {!peer && (
          <button
            className="crew-soft"
            onClick={() => choose('voice')}
            aria-label={group ? 'Chamar a turma' : 'Abrir call da comunidade'}
          >
            <Icon name="headphones" />
            <span>{group ? 'Chamar' : 'Call'}</span>
          </button>
        )}
        {peer && onCall && (
          <button className="crew-soft" disabled={busy} onClick={onCall} aria-label="Ligar por voz">
            <Icon name="phone" />
            <span>Ligar</span>
          </button>
        )}
        <ThemeButton />
        <button
          aria-label="Buscar mensagens"
          title="Buscar mensagens"
          onClick={() => setSearch(search === null ? '' : null)}
        >
          <Icon name="search" />
        </button>
        {onManage && (
          <button title="Participantes e capa" aria-label="Participantes e capa" onClick={onManage}>
            <Icon name="more" />
          </button>
        )}
      </header>
      {search !== null && (
        <div className="crew-query">
          <input
            autoFocus
            type="search"
            aria-label="Buscar nesta conversa"
            placeholder="Buscar nas mensagens carregadas"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearch(null)
            }}
          />
          <button aria-label="Fechar busca" onClick={() => setSearch(null)}>
            <Icon name="x" />
          </button>
        </div>
      )}
      <div
        className="crew-history"
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 100
        }}
      >
        <div className="crew-column">
          {!search && hero}
          {loading ? (
            <p role="status">Carregando mensagens…</p>
          ) : !shown.length ? (
            <div className="crew-empty">
              {search ? (
                'Nenhuma mensagem encontrada.'
              ) : (
                <>
                  <strong>{peer ? 'Dê um oi para ' + name : 'Comece a conversa'}</strong>
                  <span>
                    {group
                      ? 'O histórico fica disponível para os membros da turma.'
                      : peer
                        ? 'Conversa privada entre vocês.'
                        : 'Todas as contas ativas podem participar.'}
                  </span>
                </>
              )}
            </div>
          ) : null}
          <div role="log" aria-live="polite">
            {shown.map((msg, i) => {
              const sender = msg.senderId === id ? currentUser : msg.sender
              const activity = msg.activity
              const reactions = hearts.filter((row) => row.message_id === msg.id)
              const mine = reactions.some((row) => row.user_id === id)
              return (
                <Fragment key={msg.id}>
                  {(!i || chatDayKey(msg.createdAt) !== chatDayKey(shown[i - 1].createdAt)) && (
                    <div className="crew-day">{chatDayLabel(msg.createdAt)}</div>
                  )}
                  <article
                    className="crew-message"
                    data-unread={other && msg.senderId === other && !msg.readAt ? msg.id : undefined}
                  >
                    <ProfileAvatar {...sender} name={sender.displayName} />
                    <div>
                      <ProfileName
                        appearance={sender.appearance}
                        name={sender.id === id ? 'Você' : sender.displayName}
                      />
                      <time dateTime={msg.createdAt}>{clock.format(new Date(msg.createdAt))}</time>
                      <p>{msg.body}</p>
                      {activity && (
                        <div className="crew-invitation">
                          {isGame(activity) ? (
                            <GameCover kind={activity} />
                          ) : (
                            <Icon
                              name={
                                activity === 'watch'
                                  ? 'screen'
                                  : activity === 'voice'
                                    ? 'headphones'
                                    : 'music'
                              }
                            />
                          )}
                          <div>
                            <strong>{activityName(activity)}</strong>
                            <small>
                              {isGame(activity)
                                ? GAME_LIMITS[activity].min +
                                  ' a ' +
                                  GAME_LIMITS[activity].max +
                                  ' pessoas'
                                : 'Convite · ' + name}
                            </small>
                          </div>
                          <div>
                            {isGame(activity) && (
                              <button
                                disabled={busy}
                                onClick={() => onLaunch({ action: activity, spectate: true })}
                              >
                                Assistir
                              </button>
                            )}
                            <button
                              className="crew-primary"
                              disabled={busy}
                              onClick={() => onLaunch({ action: activity, senderId: msg.senderId })}
                            >
                              {isGame(activity)
                                ? 'Jogar'
                                : activity === 'watch'
                                  ? 'Assistir'
                                  : activity === 'music'
                                    ? 'Ouvir junto'
                                    : 'Entrar'}
                            </button>
                          </div>
                        </div>
                      )}
                      <button
                        className="crew-heart"
                        data-count={Boolean(reactions.length)}
                        aria-pressed={mine}
                        aria-label={mine ? 'Remover coração' : 'Reagir com coração'}
                        onClick={() => void react(msg.id, mine)}
                      >
                        {mine ? '♥' : '♡'} {reactions.length || ''}
                      </button>
                    </div>
                  </article>
                </Fragment>
              )
            })}
          </div>
        </div>
      </div>
      <div className="crew-column crew-write">
        {error && (
          <button role="alert" onClick={() => setError('')}>
            {error} ×
          </button>
        )}
        <div className="crew-shortcuts">
          <button
            onClick={() => {
              setFilter('')
              choose('games')
            }}
          >
            <Icon name="gamepad" />
            Jogos
          </button>
          <button onClick={() => choose('music')}>
            <Icon name="music" />
            Música
          </button>
          <button onClick={() => choose('share')}>
            <Icon name="screen" />
            Tela
          </button>
        </div>
        {emoji && (
          <div className="crew-emoji">
            {['👍', '❤️', '😂', '🔥', '🫶', '👀', '👏', '🎉'].map((item) => (
              <button
                key={item}
                onClick={() => {
                  if (draft.length + item.length <= 2000) updateDraft(draft + item)
                  setEmoji(false)
                }}
              >
                {item}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void send(draft.trim())
          }}
        >
          <button type="button" aria-label="Inserir emoji" onClick={() => setEmoji(!emoji)}>
            ☺
          </button>
          <textarea
            rows={1}
            maxLength={2000}
            value={draft}
            disabled={sending}
            placeholder={'Mensagem para ' + name}
            aria-label={'Mensagem para ' + name}
            onChange={(e) => updateDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                void send(draft.trim())
              }
            }}
          />
          <button className="crew-send" disabled={sending || !draft.trim()} aria-label="Enviar mensagem">
            <Icon name="send" />
          </button>
        </form>
      </div>
      {chooser && (
        <GameModal
          wide={chooser === 'games'}
          className="home-dialog"
          title={
            chooser === 'games'
              ? 'Qual vai ser o jogo?'
              : chooser === 'share'
                ? 'Compartilhar tela'
                : activityName(chooser)
          }
          onClose={() => choose(null)}
        >
          {chooser === 'games' ? (
            <div className="crew-catalog">
              <input
                autoFocus
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Buscar jogo"
                aria-label="Buscar jogo"
              />
              <div>
                {GAME_KINDS.filter((kind) =>
                  GAME_LIMITS[kind].name.toLowerCase().includes(filter.toLowerCase()),
                ).map((kind) => {
                  const { name, min, max } = GAME_LIMITS[kind]
                  return (
                    <button key={kind} onClick={() => choose(kind)}>
                      <GameCover kind={kind} />
                      <strong>{name}</strong>
                      <small>{min === max ? min : min + ' a ' + max} pessoas</small>
                    </button>
                  )
                })}
              </div>
              <button
                className="crew-soft"
                onClick={() => {
                  choose(null)
                  void onLaunch({ action: 'games' })
                }}
              >
                Abrir central de jogos
              </button>
            </div>
          ) : (
            <div className="group-form">
              {chooser !== 'share' && isGame(chooser) && <GameCover kind={chooser} />}
              <p>
                Em <strong>{name}</strong> ·{' '}
                {peer ? 'só entre vocês' : group ? 'só para os membros' : 'aberto à comunidade'}.{' '}
                {connected
                  ? 'Você continua na call, com o microfone como está.'
                  : 'Você entra com o microfone desligado.'}
                {chooser === 'share'
                  ? ' O convite só será enviado com a transmissão no ar.'
                  : ''}
              </p>
              <button
                className="crew-primary"
                disabled={busy || sending}
                onClick={() => void launch(true)}
              >
                {chooser === 'share' ? 'Compartilhar e convidar' : 'Enviar convite e entrar'}
              </button>
              <button
                className="crew-soft"
                disabled={busy || sending}
                onClick={() => void launch(false)}
              >
                Entrar sem convidar
              </button>
            </div>
          )}
        </GameModal>
      )}
    </section>
  )
}
