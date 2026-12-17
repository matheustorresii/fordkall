-- Synthetic accounts only. Run after the migrations in a local Supabase database.
begin;
set local statement_timeout='15s';
insert into auth.users(id,email,raw_user_meta_data) values
 ('a9eac000-0000-4000-8000-000000000001','group-a@fordkall.invalid','{"display_name":"Ana"}'),
 ('a9eac000-0000-4000-8000-000000000002','group-b@fordkall.invalid','{"display_name":"Bia"}'),
 ('a9eac000-0000-4000-8000-000000000003','group-c@fordkall.invalid','{"display_name":"Caio"}');
set local role authenticated;
do $$
declare
  a uuid:='a9eac000-0000-4000-8000-000000000001';
  b uuid:='a9eac000-0000-4000-8000-000000000002';
  c uuid:='a9eac000-0000-4000-8000-000000000003';
  r text; pair text; msg uuid; dm uuid; general uuid;
begin
  perform set_config('request.jwt.claim.sub',a::text,true);
  r:=public.create_call_group('Teste',array[b],1);
  pair:=public.create_call_group('DM',array[b],0,true);
  assert pair<>r;
  insert into public.direct_messages(user_low,user_high,sender_id,body,activity)
    values(a,b,a,'Vamos ouvir?','music') returning id into dm;
  insert into public.community_messages(sender_id,body,activity)
    values(a,'Ao vivo','watch') returning id into general;
  begin
    insert into public.community_messages(sender_id,body,activity)
      values(a,'Convite inválido','invalid');
    raise exception 'unexpected activity';
  exception when check_violation then null; end;
  assert (select count(*)=2 from public.my_call_groups());
  insert into public.group_messages(room_code,sender_id,body,activity) values (r,a,'Bora jogar?','truco') returning id into msg;
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.create_call_group('DM',array[a],0,true)=pair;
  assert (select count(*)=1 from public.group_messages where id=msg);
  assert (select activity='music' from public.direct_messages where id=dm);
  insert into public.message_hearts(direct_id) values(dm);
  insert into public.message_hearts(community_id) values(general);
  insert into public.message_hearts(group_id) values(msg);
  assert (select count(*)=3 from public.message_hearts where message_id in (dm,general,msg));
  begin
    perform public.edit_call_group(r,2);
    raise exception 'non-owner updated cover';
  exception when raise_exception then
    if sqlerrm <> 'OWNER_REQUIRED' then raise; end if;
  end;
  begin
    insert into public.group_messages(room_code,sender_id,body) values(r,a,'forged');
    raise exception 'forged sender';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',c::text,true);
  assert not exists(select from public.my_call_groups());
  assert not exists(select from public.call_groups where room_code=r);
  assert (select count(*)=1 from public.message_hearts where message_id in (dm,general,msg));
  assert (select activity='watch' from public.community_messages where id=general);
  assert not exists(select from public.direct_messages where id=dm);
  assert not exists(select from public.group_messages where id=msg);
  assert not exists(select from public.message_hearts where message_id=msg);
  begin
    insert into public.message_hearts(group_id) values(msg);
    raise exception 'heart on private message';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.group_messages(room_code,sender_id,body) values(r,c,'outsider');
    raise exception 'outsider posted';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform public.edit_call_group(r,3,array[c]);
  perform set_config('request.jwt.claim.sub',c::text,true);
  assert (select count(*)=1 from public.my_call_groups() where cover=3 and room_code=r);
  assert (select count(*)=1 from public.message_hearts where message_id=msg);
  assert not exists(select from public.call_groups where room_code=pair);
end; $$;
reset role;
update public.profiles set status='suspended' where id='a9eac000-0000-4000-8000-000000000003';
set local role authenticated;
do $$begin
  assert not exists(select from public.my_call_groups());
  assert not exists(select from public.group_messages);
end;$$;
rollback;
