export const normalizeDisplayName = (value: string) => value.trim().replace(/\s+/g, ' ')

export const normalizeRoomCode = (value: string) =>
  value.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9_-]/g, '').toUpperCase()

export const roomCodeFromInput = (value: string) => {
  const trimmedValue = value.trim()
  if (!trimmedValue) return ''

  const roomQuery = trimmedValue.match(/[?&]room=([^&#]+)/i)?.[1]
  if (roomQuery) {
    try {
      return normalizeRoomCode(decodeURIComponent(roomQuery))
    } catch {
      return normalizeRoomCode(roomQuery)
    }
  }

  if (trimmedValue.toLocaleLowerCase().startsWith('fordkall://')) {
    try {
      const url = new URL(trimmedValue)
      const explicitRoom = url.searchParams.get('room')
      const routeRoom = url.hostname.toLocaleLowerCase() === 'join'
        ? url.pathname.replace(/^\/+/, '')
        : url.hostname
      return normalizeRoomCode(explicitRoom || routeRoom)
    } catch {
      return ''
    }
  }

  return normalizeRoomCode(trimmedValue)
}

export const getRoomCodeFromUrl = () => {
  if (typeof window === 'undefined') return ''
  const room = new URL(window.location.href).searchParams.get('room')
  return room ? normalizeRoomCode(room) : ''
}

export const createRoomInviteUrl = (roomCode: string) => {
  const normalizedRoom = normalizeRoomCode(roomCode)
  if (typeof window === 'undefined') return `?room=${encodeURIComponent(normalizedRoom)}`

  const url = new URL(
    window.fordKallDesktop ? 'https://fordkall.11a3.dev/' : window.location.href,
  )
  url.search = ''
  url.searchParams.set('room', normalizedRoom)
  url.hash = ''
  return url.toString()
}

export const replaceRoomCodeInCurrentUrl = (roomCode: string) => {
  if (typeof window === 'undefined') return
  const normalizedRoom = normalizeRoomCode(roomCode)
  const url = new URL(window.location.href)
  url.search = ''
  if (normalizedRoom) url.searchParams.set('room', normalizedRoom)
  url.hash = ''
  window.history.replaceState(null, '', url)
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const generateRoomCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  const characters = [...bytes].map(
    (value) => ROOM_CODE_ALPHABET[value % ROOM_CODE_ALPHABET.length],
  )
  return `${characters.slice(0, 3).join('')}-${characters.slice(3, 7).join('')}-${characters.slice(7).join('')}`
}
