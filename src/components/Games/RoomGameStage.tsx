import { useEffect, useId, type ReactNode } from 'react'
import {
  takeGameCue,
  type GameAttention,
  type HeardGameCues,
} from '../../games/gameAttention'
import type { GameKind } from '../../games/gameParticipation'
import { playCallSound } from '../../services/callSounds'
import type { ContextMenuPoint, ParticipantMedia } from '../../types'
import { CameraVideo } from '../Participants/CameraVideo'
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
}) {
  const camerasId = useId()
  const cameras = participants.filter((person) => person.cameraEnabled)
  const showCameras = cameras.length > 0 && camerasVisible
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
      () =>
        current &&
        Date.now() - started < 1200 &&
        takeGameCue(heardCues, kind, scope, cue),
    )
    return () => {
      current = false
    }
  }, [active, cue, heardCues, kind, scope])

  return (
    <div className="room-game-stage">
      <div className="room-game-stage__table">{children}</div>
      {(attention || cameras.length > 0) && (
        <>
          <div className="room-game-stage__toolbar">
            <div
              className="game-attention"
              data-tone={attention?.tone}
              role="status"
              aria-atomic="true"
              title={
                (attention &&
                  [attention.title, attention.detail]
                    .filter(Boolean)
                    .join(' · ')) ||
                undefined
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
                aria-controls={camerasId}
                aria-expanded={showCameras}
                aria-label={
                  showCameras
                    ? 'Recolher câmeras na mesa'
                    : 'Mostrar câmeras na mesa'
                }
                className="room-game-stage__camera-toggle"
                onClick={onCameraVisibilityChange}
                type="button"
              >
                <Icon name="camera" />
                <span>Câmeras</span>
                <b>{cameras.length}</b>
                <Icon name="chevron" />
              </button>
            )}
          </div>
          {cameras.length > 0 && (
            <section
              aria-label="Câmeras na mesa"
              className="game-cameras"
              hidden={!showCameras}
              id={camerasId}
            >
              {showCameras &&
                cameras.map((person) => (
                  <button
                    aria-label={`Controles de ${person.name}${person.isLocal ? ', você' : ''}`}
                    className={`game-camera ${activeSpeakerIds.has(person.id) ? 'is-speaking' : ''}`}
                    key={person.id}
                    onClick={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect()
                      onParticipantMenu(person.id, {
                        x: rect.right,
                        y: rect.bottom,
                      })
                    }}
                    onContextMenu={(event) => {
                      event.preventDefault()
                      onParticipantMenu(person.id, {
                        x: event.clientX,
                        y: event.clientY,
                      })
                    }}
                    title={
                      person.isLocal ? `${person.name} (você)` : person.name
                    }
                    type="button"
                  >
                    <span className="game-camera__preview">
                      {active && person.cameraTrack ? (
                        <CameraVideo
                          isLocal={person.isLocal}
                          track={person.cameraTrack}
                        />
                      ) : (
                        <Icon name="camera" />
                      )}
                    </span>
                    <span className="game-camera__name">
                      {person.isLocal ? 'Você' : person.name}
                      {person.microphoneMuted && <Icon name="micOff" />}
                    </span>
                  </button>
                ))}
            </section>
          )}
        </>
      )}
    </div>
  )
}
