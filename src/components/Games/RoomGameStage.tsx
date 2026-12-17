import { useEffect, useState, type ReactNode } from 'react'
import { takeGameCue, type GameAttention, type HeardGameCues } from '../../games/gameAttention'
import type { GameKind } from '../../games/gameParticipation'
import { playCallSound } from '../../services/callSounds'
import type { ContextMenuPoint, ParticipantMedia } from '../../types'
import { CameraContext, GameAvatar, GameCamera } from './GameCamera'
import { useGameParticipationUi } from './GameParticipationContext'
import { GameModal } from './GameTable'
import { Icon } from '../ui/Icon'
import './RoomGameStage.css'

export function RoomGameStage({
  active,
  activeSpeakerIds,
  attention,
  camerasVisible,
  children,
  heardCues,
  kind,
  onCameraVisibilityChange,
  onParticipantMenu,
  participants,
  seatedIds,
}: {
  active: boolean
  activeSpeakerIds: Set<string>
  attention: GameAttention | null
  camerasVisible: boolean
  children: ReactNode
  heardCues: HeardGameCues
  kind: GameKind | 'hub'
  onCameraVisibilityChange: () => void
  onParticipantMenu: (id: string, point: ContextMenuPoint) => void
  participants: ParticipantMedia[]
  seatedIds?: string[]
}) {
  const participation = useGameParticipationUi()
  const [settings, setSettings] = useState(false)
  const [large, setLarge] = useState(false)
  const [focus, setFocus] = useState<string | null>(null)
  const [hidden, setHidden] = useState<string[]>([])
  const cameras = participants.filter((person) => person.cameraEnabled)
  const visible = (person: ParticipantMedia) =>
    active && camerasVisible && person.cameraEnabled && !hidden.includes(person.id)
  const shown = cameras.filter(visible)
  const focused = shown.find((person) => person.id === focus)
  const seatGame = ['odin', 'kiwi', 'coup', 'poker', 'truco', 'mind', 'viracor', 'sintonia'].includes(kind)
  const seats = new Set(
    seatGame ? (seatedIds ?? (attention ? participation?.members.map((p) => p.id) : [])) : [],
  )
  const rail = shown.filter((person) => person !== focused && !seats.has(person.id))
  if (focused) rail.unshift(focused)
  const toggle = (id: string) => setFocus((current) => (current === id ? null : id))
  const mode = camerasVisible ? (large ? 'Grande' : 'Normal') : 'Só avatares'
  const changeMode = (value: string) => {
    const on = value !== 'Só avatares'
    if (on !== camerasVisible) onCameraVisibilityChange()
    if (on) setLarge(value === 'Grande')
    setFocus(null)
  }
  const changeVisibility = (person: ParticipantMedia) => {
    if (!camerasVisible) onCameraVisibilityChange()
    if (focus === person.id) setFocus(null)
    setHidden((ids) => (visible(person) ? [...ids, person.id] : ids.filter((id) => id !== person.id)))
  }
  const scope = attention?.scope
  const cue = attention?.cue
  useEffect(() => {
    if (kind === 'hub' || !scope || !active) return
    takeGameCue(heardCues, kind, scope)
    if (!cue) return
    let current = true
    const started = Date.now()
    playCallSound(
      'game-turn',
      () => current && Date.now() - started < 1200 && takeGameCue(heardCues, kind, scope, cue),
    )
    return () => {
      current = false
    }
  }, [active, cue, heardCues, kind, scope])

  return (
    <CameraContext.Provider
      value={{
        participants,
        visible,
        focus,
        toggle,
        speaking: activeSpeakerIds,
        menu: onParticipantMenu,
      }}
    >
      <div className="room-game-stage" data-game={kind} data-camera-size={mode}>
        <div className="room-game-stage__table" key={kind}>
          {children}
        </div>
        {rail.length > 0 && (
          <section aria-label="Câmeras na mesa" className="game-cameras">
            {rail.map((person) => (
              <div key={person.id} className={`game-bubble ${person === focused ? 'is-focused' : ''}`}>
                <GameCamera id={person.id} name={person.name} rail />
                <button
                  className="game-bubble__name"
                  aria-label={`Controles de ${person.name}`}
                  title={`Controles de ${person.name}`}
                  type="button"
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect()
                    onParticipantMenu(person.id, { x: rect.right, y: rect.bottom })
                  }}
                >
                  {person.microphoneMuted && <Icon name="micOff" />}
                  <span>{person.isLocal ? 'Você' : person.name}</span>
                  <Icon name="more" />
                </button>
              </div>
            ))}
          </section>
        )}
        {(attention || cameras.length > 0) && (
          <div className="room-game-stage__toolbar">
            <div
              className="game-attention"
              data-tone={attention?.tone}
              role="status"
              aria-atomic="true"
              title={
                attention ? [attention.title, attention.detail].filter(Boolean).join(' · ') : undefined
              }
            >
              {attention && (
                <>
                  {attention.tone !== 'quiet' && (
                    <Icon name={attention.tone === 'turn' ? 'play' : 'bell'} />
                  )}
                  <strong>{attention.title}</strong>
                  {attention.detail && <span>{attention.detail}</span>}
                </>
              )}
            </div>
            {cameras.length > 0 && (
              <button
                className="room-game-stage__camera-toggle"
                type="button"
                aria-haspopup="dialog"
                aria-label="Câmeras na mesa"
                title="Câmeras na mesa"
                onClick={() => setSettings(true)}
              >
                <Icon name={shown.length ? 'camera' : 'cameraOff'} />
                <span>Câmeras</span>
                <b>{shown.length}</b>
                <Icon name="chevron" />
              </button>
            )}
          </div>
        )}
        {settings && active && (
          <GameModal
            title="Câmeras na mesa"
            className="game-camera-settings"
            onClose={() => setSettings(false)}
            detail="Esses ajustes só mudam o que você vê. Para parar de enviar vídeo, desligue sua câmera na call."
          >
            <div role="group" aria-label="Tamanho das câmeras" className="game-camera-sizes">
              {['Só avatares', 'Normal', 'Grande'].map((value) => (
                <button
                  key={value}
                  aria-pressed={mode === value}
                  onClick={() => changeMode(value)}
                  type="button"
                >
                  {value}
                </button>
              ))}
            </div>
            {participants.map((person) => (
              <div key={person.id} className="game-camera-person">
                <GameAvatar person={person} name={person.name} />
                <div>
                  <strong>
                    {person.name}
                    {person.isLocal && ' (você)'}
                  </strong>
                  <small>
                    {!person.cameraEnabled
                      ? 'Câmera desligada'
                      : !visible(person)
                        ? 'Oculta para você'
                        : person.cameraTrack
                          ? 'Visível na mesa'
                          : 'Conectando vídeo…'}
                  </small>
                </div>
                {person.cameraEnabled && (
                  <button
                    type="button"
                    className="game-action"
                    onClick={() => changeVisibility(person)}
                    aria-label={`${visible(person) ? 'Ocultar' : 'Mostrar'} câmera de ${person.name}`}
                  >
                    {visible(person) ? 'Ocultar' : 'Mostrar'}
                  </button>
                )}
                <button
                  type="button"
                  className="game-icon-button"
                  aria-label={`Controles de ${person.name}`}
                  title="Controles da call"
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect()
                    setSettings(false)
                    onParticipantMenu(person.id, { x: rect.right, y: rect.bottom })
                  }}
                >
                  <Icon name="more" />
                </button>
              </div>
            ))}
            <p className="game-modal__hint">Toque em um rosto para ampliar ou reduzir o vídeo.</p>
            <div className="game-modal__actions">
              <button
                className="game-action game-action--primary"
                type="button"
                onClick={() => setSettings(false)}
              >
                Voltar à mesa
              </button>
            </div>
          </GameModal>
        )}
      </div>
    </CameraContext.Provider>
  )
}
