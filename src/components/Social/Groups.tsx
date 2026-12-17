import { useEffect, useState } from 'react'
import { getSocialProfileCards, searchSocialUsers } from '../../services/social'
import type { Group, SocialUser } from '../../types/social'
import { GameModal } from '../Games/GameTable'
import { Icon } from '../ui/Icon'
import { ProfileAvatar } from '../ui/ProfileAvatar'

const covers = ['Sem arte', 'No sofá', 'Na pista', 'Cineclube']
export const groupIcon = (cover: number) => './turmas/figura-' + [10, 8, 11, 9][cover] + '.webp'

export function GroupEditor({
  me,
  group,
  onClose,
  onSave,
  preview,
}: {
  me: string
  group?: Group
  onClose: () => void
  preview?: SocialUser[]
  onSave: (name: string, cover: number, add: string[]) => Promise<void>
}) {
  const [name, setName] = useState(group?.name ?? '')
  const [cover, setCover] = useState(group?.cover ?? 0)
  const [selected, setSelected] = useState<SocialUser[]>([])
  const [members, setMembers] = useState<SocialUser[]>([])
  const [term, setTerm] = useState('')
  const [matches, setMatches] = useState<SocialUser[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const editable = !group || group.owner_id === me
  const memberKey = group?.member_ids.join(',') ?? ''
  useEffect(() => {
    if (!memberKey) return
    let live = true
    const ids = memberKey.split(',')
    if (preview) setMembers(preview.filter((user) => ids.includes(user.id)))
    else
      void getSocialProfileCards(ids)
        .then((cards) => {
          if (live) setMembers([...cards.values()])
        })
        .catch(() => {
          if (live) setError('Não foi possível carregar os membros.')
        })
    return () => {
      live = false
    }
  }, [memberKey, preview])
  useEffect(() => {
    if (!editable) return
    let live = true
    const timeout = setTimeout(async () => {
      try {
        const results =
          preview?.filter((p) => p.displayName.toLowerCase().includes(term.toLowerCase())) ??
          (await searchSocialUsers(term))
        if (live) setMatches(results.filter((u) => u.id !== me && !memberKey.split(',').includes(u.id)))
      } catch {
        if (live) setError('Não foi possível buscar pessoas.')
      }
    }, 200)
    return () => {
      live = false
      clearTimeout(timeout)
    }
  }, [me, memberKey, term, preview, editable])
  return (
    <GameModal
      title={group ? group.name : 'Nova turma'}
      detail={
        editable
          ? 'Só as pessoas adicionadas aqui têm acesso ao histórico e à call.'
          : 'Só quem criou a turma pode alterar a capa e adicionar pessoas.'
      }
      className="home-dialog"
      onClose={onClose}
    >
      <form
        className="group-form"
        onSubmit={async (e) => {
          e.preventDefault()
          if (saving || !name.trim() || (!group && !selected.length)) return
          setSaving(true)
          try {
            await onSave(
              name.trim(),
              cover,
              selected.map((u) => u.id),
            )
            onClose()
          } catch {
            setError(
              'Não foi possível salvar a turma. Verifique se os participantes estão ativos e tente de novo.',
            )
          } finally {
            setSaving(false)
          }
        }}
      >
        {!group && (
          <label>
            Nome da turma
            <input
              required
              maxLength={48}
              placeholder="Ex. Só mais uma"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        {editable && (
          <>
            <strong>Capa da call</strong>
            <div className="cover-picker">
              {covers.map((label, index) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => setCover(index)}
                  aria-pressed={cover === index}
                >
                  <span className={'crew-art cover-' + index}>
                    {index === 0 && <Icon name="headphones" />}
                  </span>
                  {label}
                </button>
              ))}
            </div>
            <small>Aparece antes de entrar na call e acompanha o tema de cada pessoa.</small>
          </>
        )}
        {group && (
          <details open={!editable}>
            <summary>{group.member_ids.length} integrantes</summary>
            {members.map((user) => (
              <div key={user.id} className="member-line">
                <ProfileAvatar {...user} name={user.displayName} />
                {user.displayName}
                {group.owner_id === user.id ? ' · Criador' : ''}
              </div>
            ))}
          </details>
        )}
        {editable && (
          <>
            <label>
              Adicionar pessoas
              <input
                type="search"
                placeholder="Buscar por nome"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
            <div className="member-choices">
              {[...selected, ...matches.filter((user) => !selected.some((u) => u.id === user.id))].map(
                (user) => {
                  const checked = selected.includes(user)
                  return (
                    <button
                      type="button"
                      aria-pressed={checked}
                      key={user.id}
                      className="member-line"
                      onClick={() =>
                        setSelected(
                          checked ? selected.filter((u) => u.id !== user.id) : [...selected, user],
                        )
                      }
                    >
                      <ProfileAvatar {...user} name={user.displayName} />
                      {user.displayName}
                      <Icon name={checked ? 'check' : 'plus'} />
                    </button>
                  )
                },
              )}
              {!matches.length && term && <small>Nenhum outro contato encontrado.</small>}
            </div>
            {error && <p role="alert">{error}</p>}
            <button
              type="submit"
              className="crew-primary"
              disabled={saving || !name.trim() || (!group && !selected.length)}
            >
              {saving
                ? 'Salvando…'
                : group
                  ? 'Salvar alterações'
                  : 'Criar turma · ' + (1 + selected.length) + ' pessoas'}
            </button>
          </>
        )}
      </form>
    </GameModal>
  )
}

export function CallCover({
  group,
  users,
  connected,
  busy,
  onEdit,
  onEnter,
}: {
  group?: Group
  users: SocialUser[]
  connected: boolean
  busy: boolean
  onEdit?: () => void
  onEnter: (mic: boolean) => void
}) {
  const [mic, setMic] = useState(false)
  const [folded, fold] = useState(false)
  const live = group?.live_ids ?? []
  const label = connected ? 'Você está na call' : live.length ? live.length + ' na call' : 'Bora falar?'
  if (folded)
    return (
      <button className="crew-folded" onClick={() => fold(false)}>
        <Icon name="headphones" />
        {label}
        <Icon name="expand" />
      </button>
    )
  return (
    <section className={'call-cover crew-art cover-' + (group?.cover ?? 1)}>
      <div className="cover-title">
        <Icon name="headphones" />
        <strong>{label}</strong>
        {onEdit && (
          <button aria-label="Trocar capa da call" title="Trocar capa da call" onClick={onEdit}>
            <Icon name="image" />
          </button>
        )}
      </div>
      {!!live.length && (
        <div className="cover-faces">
          {users.slice(0, 5).map((user) => (
            <ProfileAvatar key={user.id} {...user} name={user.displayName} />
          ))}
          <span>
            {users
              .slice(0, 3)
              .map((u) => u.displayName)
              .join(', ')}
            {live.length > 3 ? ' e mais ' + (live.length - 3) : ''}
          </span>
        </div>
      )}
      <div className="cover-buttons">
        <button className="crew-primary" disabled={busy} onClick={() => onEnter(mic)}>
          {connected ? 'Voltar à call' : live.length ? 'Entrar na call' : 'Iniciar call'}
        </button>
        {!connected && (
          <button
            aria-pressed={mic}
            aria-label={mic ? 'Desligar microfone antes de entrar' : 'Ligar microfone ao entrar'}
            onClick={() => setMic(!mic)}
          >
            <Icon name={mic ? 'mic' : 'micOff'} />
            <span>Mic {mic ? 'ligado' : 'desligado'}</span>
          </button>
        )}
      </div>
      <button className="fold-cover" aria-label="Recolher chamada" onClick={() => fold(true)}>
        <Icon name="collapse" />
      </button>
    </section>
  )
}
