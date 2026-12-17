-- Calls made from a DM share its two-person room. Inviting someone to an
-- existing call never changes the membership of a protected room.
create or replace function public.start_direct_call(p_recipient uuid, p_room_code text default null)
returns public.direct_calls language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  invitation public.direct_calls;
  destination text;
begin
  if not public.is_active_social_user() then raise exception 'ACTIVE_ACCOUNT_REQUIRED'; end if;
  if p_recipient = me or not exists (
    select 1 from public.profiles where id = p_recipient and status = 'active'
  ) then raise exception 'CALL_UNAVAILABLE'; end if;

  -- Lock both people in the same order for A -> B and B -> A.
  perform pg_advisory_xact_lock(hashtextextended(least(me::text, p_recipient::text), 41));
  perform pg_advisory_xact_lock(hashtextextended(greatest(me::text, p_recipient::text), 41));
  update public.direct_calls set status = 'missed', ended_at = now()
    where status = 'ringing' and expires_at <= now()
      and (me in (caller_id, recipient_id) or p_recipient in (caller_id, recipient_id));
  if (select count(*) from public.direct_calls
      where caller_id = me and created_at > now() - interval '5 minutes') >= 5
    then raise exception 'CALL_RATE_LIMIT'; end if;
  if exists (
    select 1 from public.social_preferences where user_id = p_recipient and do_not_disturb
  ) then raise exception 'CALL_DO_NOT_DISTURB'; end if;
  if exists (
    select 1 from public.direct_calls where status = 'ringing'
      and (me in (caller_id, recipient_id) or p_recipient in (caller_id, recipient_id))
  ) then raise exception 'CALL_BUSY'; end if;
  if exists (
    select 1 from public.livekit_token_issuances
    where user_id = p_recipient and connection_succeeded is true and room_left_at is null
      and room_seen_at > now() - interval '90 seconds'
  ) then raise exception 'CALL_BUSY'; end if;

  if nullif(trim(p_room_code), '') is null then
    destination := public.create_call_group('Conversa privada', array[p_recipient], 0, true);
  else
    if not exists (
      select 1 from public.livekit_token_issuances
      where user_id = me and room_name = p_room_code and connection_succeeded is true
        and room_left_at is null and room_seen_at > now() - interval '90 seconds'
    ) then raise exception 'CALL_ROOM_REQUIRED'; end if;
    if p_room_code ~ '^FKT-[A-F0-9]{32}$' and not exists (
      select 1 from public.call_groups
      where room_code = p_room_code and member_ids @> array[me, p_recipient]
    ) then raise exception 'GROUP_MEMBERSHIP_REQUIRED'; end if;
    destination := p_room_code;
  end if;

  insert into public.direct_calls(caller_id, recipient_id, room_code)
    values (me, p_recipient, destination) returning * into invitation;
  return invitation;
end; $$;

revoke all on function public.start_direct_call(uuid, text) from public, anon;
grant execute on function public.start_direct_call(uuid, text) to authenticated;
