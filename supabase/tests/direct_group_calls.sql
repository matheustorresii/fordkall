-- Run on a disposable local database after the group and call migrations.
begin;
set local statement_timeout = '15s';
set local plpgsql.check_asserts = on;

insert into auth.users(id, email, raw_user_meta_data) values
  ('acdc1000-0000-4000-8000-000000000001', 'direct-a@fordkall.invalid', '{"display_name":"Ana"}'),
  ('acdc1000-0000-4000-8000-000000000002', 'direct-b@fordkall.invalid', '{"display_name":"Bia"}'),
  ('acdc1000-0000-4000-8000-000000000003', 'direct-c@fordkall.invalid', '{"display_name":"Caio"}'),
  ('acdc1000-0000-4000-8000-000000000004', 'direct-d@fordkall.invalid', '{"display_name":"Davi"}'),
  ('acdc1000-0000-4000-8000-000000000005', 'direct-e@fordkall.invalid', '{"display_name":"Eva"}');
update public.profiles set status = 'suspended' where id = 'acdc1000-0000-4000-8000-000000000005';

create function pg_temp.expect_call_error(recipient uuid, room text, expected text)
returns void language plpgsql as $$
begin
  perform public.start_direct_call(recipient, room);
  raise exception 'Unexpected successful call, expected %', expected;
exception when raise_exception then
  if sqlerrm <> expected then raise; end if;
end; $$;

set local role authenticated;
do $$
declare
  a uuid := 'acdc1000-0000-4000-8000-000000000001';
  b uuid := 'acdc1000-0000-4000-8000-000000000002';
  c uuid := 'acdc1000-0000-4000-8000-000000000003';
  suspended uuid := 'acdc1000-0000-4000-8000-000000000005';
  invitation public.direct_calls;
  pair_code text;
  group_code text;
begin
  assert has_function_privilege('authenticated', 'public.start_direct_call(uuid,text)', 'execute');
  assert not has_function_privilege('anon', 'public.start_direct_call(uuid,text)', 'execute');
  assert not has_table_privilege('authenticated', 'public.direct_calls', 'insert');

  perform set_config('request.jwt.claim.sub', suspended::text, true);
  perform pg_temp.expect_call_error(b, null, 'ACTIVE_ACCOUNT_REQUIRED');
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform pg_temp.expect_call_error(a, null, 'CALL_UNAVAILABLE');
  perform pg_temp.expect_call_error(suspended, null, 'CALL_UNAVAILABLE');

  -- A two-member group and a direct conversation must remain separate.
  group_code := public.create_call_group('Turma de teste', array[b], 0, false);
  invitation := public.start_direct_call(b);
  pair_code := invitation.room_code;
  assert invitation.status = 'ringing' and invitation.caller_id = a and invitation.recipient_id = b;
  assert pair_code ~ '^FKT-[A-F0-9]{32}$' and pair_code <> group_code;
  assert exists (select 1 from public.call_groups
    where room_code = pair_code and is_direct and member_ids = array[a, b]);
  perform pg_temp.expect_call_error(c, null, 'CALL_BUSY');

  perform set_config('request.jwt.claim.sub', c::text, true);
  assert not exists (select 1 from public.direct_calls where id = invitation.id);
  assert not exists (select 1 from public.call_groups where room_code = pair_code);
  perform pg_temp.expect_call_error(b, null, 'CALL_BUSY');

  perform set_config('request.jwt.claim.sub', b::text, true);
  assert (public.respond_direct_call(invitation.id, 'accept')).status = 'accepted';
  perform public.respond_direct_call(invitation.id, 'end');
  assert public.create_call_group('Conversa privada', array[a], 0, true) = pair_code;
  invitation := public.start_direct_call(a, '  ');
  assert invitation.room_code = pair_code;
  perform public.respond_direct_call(invitation.id, 'cancel');
  insert into public.social_preferences(user_id, do_not_disturb) values (b, true)
    on conflict (user_id) do update set do_not_disturb = true;
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform pg_temp.expect_call_error(b, null, 'CALL_DO_NOT_DISTURB');
  perform set_config('request.jwt.claim.sub', b::text, true);
  update public.social_preferences set do_not_disturb = false where user_id = b;

  perform set_config('request.jwt.claim.sub', a::text, true);
  perform pg_temp.expect_call_error(b, group_code, 'CALL_ROOM_REQUIRED');
  perform set_config('fk_test.pair_code', pair_code, true);
  perform set_config('fk_test.group_code', group_code, true);
end; $$;

reset role;
do $$
declare
  a uuid := 'acdc1000-0000-4000-8000-000000000001';
  d uuid := 'acdc1000-0000-4000-8000-000000000004';
  pair_code text := current_setting('fk_test.pair_code');
  group_code text := current_setting('fk_test.group_code');
begin
  assert (select is_private from public.call_rooms where code = pair_code);
  insert into public.call_rooms(code, is_private, created_by)
    values ('FK-TEST-EXISTING', false, a), ('FK-TEST-STALE', true, a);
  insert into public.livekit_token_issuances(user_id, room_name, connection_succeeded, room_seen_at)
    values (a, pair_code, true, now()), (a, group_code, true, now()),
           (a, 'FK-TEST-EXISTING', true, now()),
           (a, 'FK-TEST-STALE', true, now() - interval '91 seconds'),
           (d, 'FK-TEST-EXISTING', true, now());
end; $$;

set local role authenticated;
do $$
declare
  a uuid := 'acdc1000-0000-4000-8000-000000000001';
  b uuid := 'acdc1000-0000-4000-8000-000000000002';
  c uuid := 'acdc1000-0000-4000-8000-000000000003';
  d uuid := 'acdc1000-0000-4000-8000-000000000004';
  pair_code text := current_setting('fk_test.pair_code');
  group_code text := current_setting('fk_test.group_code');
  destination text;
  invitation public.direct_calls;
begin
  perform set_config('request.jwt.claim.sub', a::text, true);
  perform pg_temp.expect_call_error(c, pair_code, 'GROUP_MEMBERSHIP_REQUIRED');
  perform pg_temp.expect_call_error(c, group_code, 'GROUP_MEMBERSHIP_REQUIRED');
  perform pg_temp.expect_call_error(c, 'FK-TEST-STALE', 'CALL_ROOM_REQUIRED');
  perform pg_temp.expect_call_error(d, null, 'CALL_BUSY');
  assert not exists (select 1 from public.direct_calls where recipient_id = c);
  assert not exists (select 1 from public.call_groups where c = any(member_ids));

  foreach destination in array array[group_code, pair_code, 'FK-TEST-EXISTING'] loop
    invitation := public.start_direct_call(b, destination);
    assert invitation.room_code = destination;
    perform public.respond_direct_call(invitation.id, 'cancel');
  end loop;
  invitation := public.start_direct_call(b, null);
  assert invitation.room_code = pair_code;
  perform public.respond_direct_call(invitation.id, 'cancel');
  assert (select count(*) = 5 from public.direct_calls where caller_id = a);
  perform pg_temp.expect_call_error(b, null, 'CALL_RATE_LIMIT');
end; $$;
rollback;
