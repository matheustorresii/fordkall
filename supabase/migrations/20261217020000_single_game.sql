-- Validate private room access again on every checkpoint RPC, including reads.
create or replace function public.require_game_room_member(p_room text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_active_social_user() or not exists (
    select 1 from public.livekit_token_issuances i
    where i.user_id=auth.uid() and i.room_name=p_room
      and i.connection_succeeded is true and i.room_left_at is null
      and i.issued_at > now()-interval '24 hours'
  ) or (p_room ~ '^FKT-[A-F0-9]{32}$' and not exists (
    select 1 from public.call_groups g where g.room_code=p_room and auth.uid()=any(g.member_ids)
  )) then
    raise exception 'GAME_ROOM_REQUIRED';
  end if;
end; $$;
revoke all on function public.require_game_room_member(text) from public,anon,authenticated;

-- A call has one active table. All topics can still hold an empty lobby and a
-- controller lease. A lease expiring during reconnection does not end a game.
create or replace function public.save_game_checkpoint(
  p_room text,p_topic text,p_session uuid,p_epoch bigint,p_state jsonb,p_private jsonb
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  participation constant text := 'ford-kall.game-participation.v1';
  revision_value bigint;
  saved_at timestamptz;
  was_active boolean;
begin
  perform public.require_game_room_member(p_room);
  if jsonb_typeof(p_state) is distinct from 'object'
    or jsonb_typeof(p_state->'gameId') is distinct from 'string'
    or jsonb_typeof(p_state->'revision') is distinct from 'number'
    or p_state->>'controllerIdentity' is distinct from auth.uid()::text
    or jsonb_typeof(p_private) is distinct from 'object'
    or jsonb_typeof(p_private->'secrets') is distinct from 'object'
    or octet_length(p_state::text)>65536 or octet_length(p_private::text)>524288
  then raise exception 'INVALID_CHECKPOINT'; end if;
  revision_value := (p_state->>'revision')::bigint;

  -- Serialize starts and resets across topics. Read the other tables only
  -- after obtaining the lock, so a concurrent commit is visible here.
  if p_topic <> participation then
    perform pg_advisory_xact_lock(hashtextextended(p_room,31017));
  end if;
  saved_at := clock_timestamp();
  select c.expires_at>saved_at and coalesce(c.public_state->>'gameId','')<>''
    into was_active
    from public.room_game_checkpoints c
    where c.room_code=p_room and c.topic=p_topic and c.owner_id=auth.uid()
      and c.owner_session=p_session and c.epoch=p_epoch and c.lease_until>saved_at
      and c.revision<revision_value
    for update;
  if not found then raise exception 'GAME_LEASE_LOST'; end if;

  -- Hand changes, reconnects and closing a legacy table must remain possible.
  if p_topic<>participation and not was_active and p_state->>'gameId'<>'' and exists (
    select 1 from public.room_game_checkpoints other
    where other.room_code=p_room and other.topic not in (p_topic,participation)
      and other.expires_at>saved_at and other.public_state->>'gameId'<>''
  ) then raise exception 'GAME_TABLE_BUSY'; end if;

  update public.room_game_checkpoints
    set public_state=p_state, private_state=p_private, revision=revision_value,
        updated_at=saved_at, expires_at=saved_at+interval '24 hours',
        lease_until=saved_at+interval '20 seconds', heartbeat_at=saved_at
    where room_code=p_room and topic=p_topic;
  return jsonb_build_object('savedAt',saved_at,'leaseUntil',saved_at+interval '20 seconds');
end; $$;
revoke all on function public.save_game_checkpoint(text,text,uuid,bigint,jsonb,jsonb) from public,anon;
grant execute on function public.save_game_checkpoint(text,text,uuid,bigint,jsonb,jsonb) to authenticated;
