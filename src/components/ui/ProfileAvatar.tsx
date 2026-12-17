import type { CSSProperties } from 'react'
import { normalizeProfileAppearance, profileAccent } from '../../services/profile'
import type { ProfileAppearance } from '../../types'
import { cosmeticAsset } from '../../services/cosmetics'

// UUIDs sorteiam uma vez para cada conta. Mensagens legadas só trazem o nome.
export const animals = ['Cachorro', 'Gato', 'Urso', 'Coelho', 'Sapo', 'Pato', 'Lontra']
export const animalAsset = (index: number) => `./turmas/figura-${index}.webp`
const fallback = (name: string) =>
  Array.from(name).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0) % animals.length
export const ProfileAvatar = ({
  avatarDataUrl,
  className = '',
  name,
  appearance,
  title,
}: {
  avatarDataUrl?: string
  className?: string
  name: string
  appearance?: Partial<ProfileAppearance>
  title?: string
}) => (
  <span
    className={`profile-avatar profile-avatar--frame-${normalizeProfileAppearance(appearance).decorationId !== 'none' ? 'none' : normalizeProfileAppearance(appearance).avatarFrame} ${className}`.trim()}
    style={{ '--profile-accent': profileAccent(appearance) } as CSSProperties}
    title={title}
  >
    {avatarDataUrl ? (
      <img alt={`Avatar de ${name}`} draggable={false} src={avatarDataUrl} />
    ) : (
      <img
        alt=""
        draggable={false}
        src={animalAsset(normalizeProfileAppearance(appearance).animalIndex ?? fallback(name))}
      />
    )}
    {cosmeticAsset('frame', normalizeProfileAppearance(appearance).decorationId) && (
      <img
        className="profile-avatar__decoration"
        alt=""
        aria-hidden="true"
        draggable={false}
        src={cosmeticAsset('frame', normalizeProfileAppearance(appearance).decorationId)}
      />
    )}
  </span>
)
