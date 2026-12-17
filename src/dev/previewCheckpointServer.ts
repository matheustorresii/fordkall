import type { CheckpointRecord } from '../games/recovery'

export function previewCheckpointServer(
  server: { current: Map<string, CheckpointRecord & { session: string }> },
  clock: { current: number },
  fail: { current: boolean },
) {
  const rpc = (identity: string) => async (name: string, args: Record<string, unknown>) => {
    await new Promise((resolve) => window.setTimeout(resolve, 8))
    const key = String(args.p_topic),
      records = server.current,
      row = records.get(key),
      now = clock.current
    const view = (row: CheckpointRecord & { session: string }) => ({
      ...structuredClone(row),
      owns: row.owner === identity && row.session === args.p_session,
      payload:
        row.owner === identity && row.session === args.p_session ? structuredClone(row.payload) : null,
      ownPrivate: structuredClone(row.payload?.secrets?.[identity]),
    })
    if (name === 'list_game_checkpoints') return [...records.values()].map(view)
    if (name === 'claim_game_checkpoint') {
      let next = row
      if (!next) {
        next = {
          topic: key,
          owner: identity,
          session: String(args.p_session),
          owns: true,
          epoch: 1,
          revision: -1,
          state: null,
          savedAt: new Date(now).toISOString(),
          heartbeatAt: new Date(now).toISOString(),
          leaseUntil: new Date(now + 20000).toISOString(),
          payload: { secrets: {}, authority: null },
        }
        records.set(key, next)
      }
      const previousHeartbeatAt = next.heartbeatAt
      if (next.session === args.p_session || Date.parse(next.leaseUntil) <= now) {
        if (next.session !== args.p_session) next.epoch++
        next.owner = identity
        next.session = String(args.p_session)
        next.leaseUntil = new Date(now + 20000).toISOString()
        next.heartbeatAt = new Date(now).toISOString()
      }
      return { ...view(next), previousHeartbeatAt }
    }
    if (name === 'save_game_checkpoint') {
      if (fail.current) throw Error('TEST_NETWORK_FAILURE')
      if (
        !row ||
        row.owner !== identity ||
        row.session !== args.p_session ||
        row.epoch !== args.p_epoch ||
        Date.parse(row.leaseUntil) <= now ||
        Number((args.p_state as { revision: number }).revision) <= row.revision
      )
        throw Error('GAME_LEASE_LOST')
      row.state = structuredClone(args.p_state) as CheckpointRecord['state']
      row.payload = structuredClone(args.p_private) as CheckpointRecord['payload']
      row.revision = row.state!.revision
      row.savedAt = new Date(now).toISOString()
      row.leaseUntil = new Date(now + 20000).toISOString()
      row.heartbeatAt = new Date(now).toISOString()
      return { savedAt: row.savedAt, leaseUntil: row.leaseUntil }
    }
    if (name === 'renew_game_checkpoints')
      return [...records.values()]
        .filter(
          (row) =>
            row.owner === identity && row.session === args.p_session && Date.parse(row.leaseUntil) > now,
        )
        .map((row) => {
          row.leaseUntil = new Date(now + 20000).toISOString()
          row.heartbeatAt = new Date(now).toISOString()
          return { topic: row.topic, leaseUntil: row.leaseUntil }
        })
    throw Error(name)
  }
  return rpc
}
