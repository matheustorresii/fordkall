import { createContext, useContext } from 'react'
import type { ParticipantMedia, ContextMenuPoint } from '../../types'
import { CameraVideo } from '../Participants/CameraVideo'
import { ProfileAvatar } from '../ui/ProfileAvatar'
import { Icon } from '../ui/Icon'

interface CameraUi {
  participants: ParticipantMedia[]
  visible: (person: ParticipantMedia) => boolean
  speaking: Set<string>
  focus: string | null
  toggle: (id: string) => void
  menu: (id: string, point: ContextMenuPoint) => void
}

export const CameraContext = createContext<CameraUi | null>(null)

export function GameAvatar({ person, name }: { person?: ParticipantMedia; name: string }) {
  return (
    <ProfileAvatar
      name={name}
      appearance={person?.appearance}
      avatarDataUrl={person?.avatarDataUrl}
      className="game-avatar"
    />
  )
}

// Keep each camera attached at a single location. In focus mode the rail owns
// the track and the player's seat switches back to their avatar.
export function GameCamera({ id, name, rail = false }: { id: string; name: string; rail?: boolean }) {
  const camera = useContext(CameraContext)
  const person = camera?.participants.find((participant) => participant.id === id)
  if (!camera || !person) return <GameAvatar name={name} />
  const visible = camera.visible(person)
  const focused = camera.focus === id && visible
  const showVideo = visible && (!focused || rail)
  const label = person.isLocal ? `${name}, você` : name
  const action = visible
    ? `${focused ? 'Reduzir' : 'Ampliar'} câmera de ${label}`
    : `Controles de ${label}`
  return (
    <button
      className={`game-camera ${camera.speaking.has(id) ? 'is-speaking' : ''}`}
      aria-label={action}
      aria-pressed={visible ? focused : undefined}
      title={action}
      type="button"
      onClick={(event) => {
        if (visible) camera.toggle(id)
        else {
          const rect = event.currentTarget.getBoundingClientRect()
          camera.menu(id, { x: rect.right, y: rect.bottom })
        }
      }}
      onContextMenu={(event) => {
        event.preventDefault()
        camera.menu(id, { x: event.clientX, y: event.clientY })
      }}
    >
      {showVideo && person.cameraTrack ? (
        <CameraVideo track={person.cameraTrack} isLocal={person.isLocal} />
      ) : (
        <GameAvatar name={name} person={person} />
      )}
      {visible && <Icon name={focused ? 'collapse' : 'expand'} />}
    </button>
  )
}
