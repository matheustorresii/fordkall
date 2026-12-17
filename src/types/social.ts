import type { GameKind } from '../games/gameParticipation'
export type Activity = GameKind | 'music' | 'watch' | 'voice'
export type CallAction = Activity | 'share' | 'games'
export type CallTarget = {
  action: CallAction
  senderId?: string
  name?: string
  spectate?: boolean
  microphone?: boolean
  onShareStarted?: () => Promise<boolean>
}
export interface Group {
  room_code: string
  owner_id: string
  name: string
  cover: number
  member_ids: string[]
  live_ids: string[]
  is_direct: boolean
  last_message?: string
}
import type { ProfileAppearance } from './index'

export interface SocialUser {
  id: string
  displayName: string
  avatarDataUrl?: string
  bio?: string
  appearance: ProfileAppearance
}

export interface SocialMessage {
  id: string
  senderId: string
  sender: SocialUser
  body: string
  createdAt: string
  readAt?: string
  activity?: Activity
}

export interface SocialConversation {
  user: SocialUser
  lastMessage: {
    senderId: string
    body: string
    createdAt: string
  }
  unreadCount: number
}

export interface SocialPresenceEntry {
  userId: string
  displayName: string
  activeRoom?: string
}
