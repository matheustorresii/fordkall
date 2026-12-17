import { supabase } from './supabase'
import { normalizeProfileAppearance } from './profile'
import type { Group, Activity, SocialConversation, SocialMessage, SocialUser } from '../types/social'

interface SocialProfileRow {
  id: string
  display_name: string
  avatar_data_url?: string | null
  bio?: string | null
  name_color?: string | null
  name_font?: string | null
  profile_theme?: string | null
  profile_accent_color?: string | null
  avatar_frame?: string | null
}

interface MessageRow {
  id: string
  user_low?: string
  user_high?: string
  sender_id: string
  body: string
  created_at: string
  read_at?: string | null
  activity?: Activity
}

const failOnError = (error: { message: string } | null) => {
  if (error) throw new Error(error.message)
}
const hydrateCosmetics = async (users: SocialUser[]) => {
  if (!users.length) return users
  const { data, error } = await supabase.rpc('get_profile_cosmetics', {
    p_user_ids: users.map((u) => u.id),
  })
  if (error) return users
  return users.map((u) => {
    const c = (data as { id: string; decoration_id: string; call_background_id: string }[]).find(
      (x) => x.id === u.id,
    )
    return c
      ? {
          ...u,
          appearance: {
            ...u.appearance,
            decorationId: c.decoration_id,
            backgroundId: c.call_background_id,
          },
        }
      : u
  })
}

const toSocialUser = (row: SocialProfileRow): SocialUser => ({
  id: row.id,
  displayName: row.display_name || 'Pessoa sem nome',
  avatarDataUrl: row.avatar_data_url || undefined,
  bio: row.bio || undefined,
  appearance: normalizeProfileAppearance({
    animalIndex: parseInt(row.id.slice(0, 8), 16) % 7,
    nameColor: row.name_color || undefined,
    nameFont: row.name_font as SocialUser['appearance']['nameFont'] | undefined,
    theme: row.profile_theme as SocialUser['appearance']['theme'] | undefined,
    accentColor: row.profile_accent_color || undefined,
    avatarFrame: row.avatar_frame as SocialUser['appearance']['avatarFrame'] | undefined,
  }),
})

const pairFor = (first: string, second: string) =>
  first < second ? { user_low: first, user_high: second } : { user_low: second, user_high: first }

export const describeSocialError = (error: unknown, action: 'load' | 'send') => {
  const message = error instanceof Error ? error.message : String(error || '')
  if (/PGRST205|relation ["']?public?\.?direct_messages|does not exist|schema cache/i.test(message)) {
    return 'As mensagens diretas ainda não estão configuradas no banco deste servidor. A migration social_hub precisa ser aplicada.'
  }
  if (/row-level security|permission denied|42501/i.test(message)) {
    return 'O servidor recusou o acesso às mensagens desta conta. Verifique se a migration social_hub e as permissões estão atualizadas.'
  }
  if (/failed to fetch|network|websocket|timeout/i.test(message)) {
    return 'Sem conexão com o serviço de mensagens. Confira sua internet e tente novamente.'
  }
  const detail = message.trim().replace(/\s+/g, ' ').slice(0, 180)
  return action === 'load'
    ? `Não foi possível carregar as mensagens${detail ? ` (${detail})` : ''}.`
    : `A mensagem não foi enviada${detail ? ` (${detail})` : ''}.`
}

export const getSocialProfileCards = async (ids: string[], includeAvatar = true) => {
  const uniqueIds = [...new Set(ids)]
  const users = new Map<string, SocialUser>()
  for (let index = 0; index < uniqueIds.length; index += 20) {
    const { data, error } = await supabase.rpc('get_social_profile_cards', {
      p_user_ids: uniqueIds.slice(index, index + 20),
      p_include_avatar: includeAvatar,
    })
    failOnError(error)
    for (const user of await hydrateCosmetics(((data || []) as SocialProfileRow[]).map(toSocialUser)))
      users.set(user.id, user)
  }
  return users
}

export const searchSocialUsers = async (query: string) => {
  const { data, error } = await supabase.rpc('search_social_users', {
    p_query: query.trim().slice(0, 48),
  })
  failOnError(error)
  return hydrateCosmetics(((data || []) as SocialProfileRow[]).map(toSocialUser))
}

const messageProfiles = new Map<string, { profile: SocialUser; until: number }>()
export const clearMessageProfiles = () => messageProfiles.clear()
const cachedProfiles = async (ids: string[]) => {
  const missing = ids.filter((id) => (messageProfiles.get(id)?.until ?? 0) < Date.now())
  if (missing.length) {
    const fresh = await getSocialProfileCards(missing)
    for (const [id, profile] of fresh) messageProfiles.set(id, { profile, until: Date.now() + 60000 })
    for (const [id, item] of messageProfiles) if (item.until <= Date.now()) messageProfiles.delete(id)
    for (const id of messageProfiles.keys()) {
      if (messageProfiles.size <= 200) break
      if (!ids.includes(id)) messageProfiles.delete(id)
    }
  }
  return messageProfiles
}
const hydrateMessages = async (rows: MessageRow[]): Promise<SocialMessage[]> => {
  await cachedProfiles([...new Set(rows.map((row) => row.sender_id))])
  return rows.map((row) => ({
    id: row.id,
    senderId: row.sender_id,
    sender: messageProfiles.get(row.sender_id)?.profile || {
      id: row.sender_id,
      displayName: 'Conta indisponível',
      appearance: normalizeProfileAppearance(),
    },
    body: row.body,
    createdAt: row.created_at,
    readAt: row.read_at || undefined,
    activity: row.activity,
  }))
}

export const getCommunityMessages = async (since?: string) => {
  const query = supabase
    .from('community_messages')
    .select('id,sender_id,body,created_at,activity')
    .order('created_at', { ascending: false })
    .limit(100)
  if (since) query.gte('created_at', since)
  const { data, error } = await query
  failOnError(error)
  return hydrateMessages(((data || []) as MessageRow[]).reverse())
}

export const sendCommunityMessage = async (senderId: string, body: string, activity?: Activity) => {
  const { data, error } = await supabase
    .from('community_messages')
    .insert({ sender_id: senderId, body: body.trim(), activity })
    .select('id,sender_id,body,created_at,activity')
    .single()
  failOnError(error)
  return (await hydrateMessages([data as MessageRow]))[0]
}

export const getDirectMessages = async (currentUserId: string, otherUserId: string, since?: string) => {
  const pair = pairFor(currentUserId, otherUserId)
  const query = supabase
    .from('direct_messages')
    .select('id,user_low,user_high,sender_id,body,created_at,read_at,activity')
    .eq('user_low', pair.user_low)
    .eq('user_high', pair.user_high)
    .order('created_at', { ascending: false })
    .limit(100)
  if (since) query.gte('created_at', since)
  const { data, error } = await query
  failOnError(error)

  const rows = ((data || []) as MessageRow[]).reverse()
  return hydrateMessages(rows)
}

export const markDirectMessagesRead = async (
  currentUserId: string,
  otherUserId: string,
  ids: string[],
) => {
  if (!ids.length) return
  const pair = pairFor(currentUserId, otherUserId)
  const { error } = await supabase
    .from('direct_messages')
    .update({ read_at: new Date().toISOString() })
    .eq('user_low', pair.user_low)
    .eq('user_high', pair.user_high)
    .eq('sender_id', otherUserId)
    .in('id', ids)
    .is('read_at', null)
  failOnError(error)
}

export const sendDirectMessage = async (
  currentUserId: string,
  otherUserId: string,
  body: string,
  activity?: Activity,
) => {
  const pair = pairFor(currentUserId, otherUserId)
  const { data, error } = await supabase
    .from('direct_messages')
    .insert({ ...pair, sender_id: currentUserId, body: body.trim(), activity })
    .select('id,user_low,user_high,sender_id,body,created_at,read_at,activity')
    .single()
  failOnError(error)
  return (await hydrateMessages([data as MessageRow]))[0]
}

export const getRecentDirectConversations = async (
  currentUserId: string,
): Promise<SocialConversation[]> => {
  const { data, error } = await supabase
    .from('direct_messages')
    .select('id,user_low,user_high,sender_id,body,created_at,read_at')
    .or(`user_low.eq.${currentUserId},user_high.eq.${currentUserId}`)
    .order('created_at', { ascending: false })
    .limit(300)
  failOnError(error)

  const conversations = new Map<
    string,
    {
      lastMessage: SocialConversation['lastMessage']
      unreadCount: number
    }
  >()
  for (const row of (data || []) as MessageRow[]) {
    if (!row.user_low || !row.user_high) continue
    const otherId = row.user_low === currentUserId ? row.user_high : row.user_low
    const existing = conversations.get(otherId)
    if (!existing) {
      conversations.set(otherId, {
        lastMessage: { senderId: row.sender_id, body: row.body, createdAt: row.created_at },
        unreadCount: row.sender_id !== currentUserId && !row.read_at ? 1 : 0,
      })
    } else if (row.sender_id !== currentUserId && !row.read_at) {
      existing.unreadCount += 1
    }
  }

  const sortedConversations = [...conversations.entries()]
    .sort((first, second) =>
      second[1].lastMessage.createdAt.localeCompare(first[1].lastMessage.createdAt),
    )
    .slice(0, 30)
  const users = await cachedProfiles(sortedConversations.map(([id]) => id))
  return sortedConversations
    .flatMap(([id, conversation]) => {
      const user = users.get(id)?.profile
      return user ? [{ user, ...conversation }] : []
    })
    .sort((first, second) => second.lastMessage.createdAt.localeCompare(first.lastMessage.createdAt))
}

export const subscribeToCommunityMessages = (onMessage: (message: SocialMessage) => void) => {
  const channel = supabase
    .channel('fk:community-messages')
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'community_messages',
      },
      (payload) => {
        void hydrateMessages([payload.new as MessageRow])
          .then(([message]) => onMessage(message))
          .catch(() => {
            /* next sync repairs a missed realtime event */
          })
      },
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}

export const subscribeToDirectMessages = (
  currentUserId: string,
  otherUserId: string,
  onMessage: (message: SocialMessage) => void,
) => {
  const pair = pairFor(currentUserId, otherUserId)
  const channel = supabase
    .channel(`fk:dm:${pair.user_low}:${pair.user_high}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'direct_messages',
      },
      (payload) => {
        const row = payload.new as MessageRow
        if (row.user_low !== pair.user_low || row.user_high !== pair.user_high) return
        void hydrateMessages([row])
          .then(([message]) => onMessage(message))
          .catch(() => {
            /* next sync repairs a missed realtime event */
          })
      },
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}

export const subscribeToDirectInbox = (onChange: () => void) => {
  const channel = supabase
    .channel('fk:dm-inbox')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'direct_messages',
      },
      onChange,
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
export async function getGroups(): Promise<Group[]> {
  const { data, error } = await supabase.rpc('my_call_groups')
  failOnError(error)
  return data ?? []
}
export async function createGroup(
  name: string,
  ids: string[],
  cover: number,
  direct = false,
): Promise<string> {
  const { data, error } = await supabase.rpc('create_call_group', {
    p_name: name,
    p_members: ids,
    p_cover: cover,
    p_direct: direct,
  })
  failOnError(error)
  if (typeof data !== 'string') throw new Error('Turma indisponível.')
  return data
}
export async function editGroup(room: string, cover: number, add: string[]) {
  const { error } = await supabase.rpc('edit_call_group', { p_room: room, p_cover: cover, p_add: add })
  failOnError(error)
}
export async function getGroupMessages(code: string, since?: string) {
  const query = supabase
    .from('group_messages')
    .select('id,sender_id,body,created_at,activity')
    .eq('room_code', code)
    .order('created_at', { ascending: false })
    .limit(100)
  if (since) query.gte('created_at', since)
  const { data, error } = await query
  failOnError(error)
  return hydrateMessages(((data || []) as MessageRow[]).reverse())
}
export async function sendGroupMessage(code: string, user: string, body: string, activity?: Activity) {
  const { data, error } = await supabase
    .from('group_messages')
    .insert({ room_code: code, sender_id: user, body: body.trim(), activity })
    .select('id,sender_id,body,created_at,activity')
    .single()
  failOnError(error)
  return (await hydrateMessages([data as MessageRow]))[0]
}
export function subscribeGroups(refresh: () => void) {
  const channel = supabase
    .channel('fk:groups')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'call_groups' }, refresh)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'group_messages' }, refresh)
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
export function subscribeGroupMessages(code: string, emit: (message: SocialMessage) => void) {
  const channel = supabase
    .channel('fk:group:' + code)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'group_messages', filter: 'room_code=eq.' + code },
      (payload) => {
        void hydrateMessages([payload.new as MessageRow])
          .then(([message]) => emit(message))
          .catch(() => {})
      },
    )
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
export async function getHearts(ids: string[]) {
  if (!ids.length) return []
  const { data, error } = await supabase
    .from('message_hearts')
    .select('message_id,user_id')
    .in('message_id', ids)
  failOnError(error)
  return (data || []) as { message_id: string; user_id: string }[]
}
export async function reactHeart(
  mode: 'direct' | 'community' | 'group',
  id: string,
  user: string,
  remove: boolean,
) {
  const { error } = remove
    ? await supabase.from('message_hearts').delete().eq('message_id', id).eq('user_id', user)
    : await supabase
        .from('message_hearts')
        .insert(
          mode === 'group'
            ? { group_id: id }
            : mode === 'direct'
              ? { direct_id: id }
              : { community_id: id },
        )
  failOnError(error)
}
