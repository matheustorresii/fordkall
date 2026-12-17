-- Private group conversations. Only the creation function can bind a new room.
-- Direct activity rooms reuse DM history, never group history.
create table public.call_groups (
  room_code text primary key references public.call_rooms(code) on delete cascade
    check (room_code ~ '^FKT-[A-F0-9]{32}$'),
  owner_id uuid not null references public.profiles(id),
  name text not null check (char_length(btrim(name)) between 1 and 48),
  cover smallint not null default 0 check (cover between 0 and 3),
  member_ids uuid[] not null check (owner_id = any(member_ids) and cardinality(member_ids) >= 2),
  is_direct boolean not null default false,
  created_at timestamptz not null default now(),
  constraint direct_pair check (not is_direct or cardinality(member_ids) = 2)
);
create unique index call_groups_direct_pair on public.call_groups(member_ids) where is_direct;
create index call_groups_by_member on public.call_groups using gin(member_ids);

create table public.group_messages (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.call_groups(room_code) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) <= 2000 and char_length(btrim(body)) > 0),
  created_at timestamptz not null default now()
);
create index group_messages_recent on public.group_messages(room_code, created_at desc);

-- A hint to open an activity. State and all private moves stay in the game protocol.
create domain public.call_activity as text check (value in ('music','watch','voice','ito','kiwi','truco','mind','poker','coup','codenames','gartic','impostor','odin','viracor','sintonia'));
alter table public.group_messages add column activity public.call_activity;
alter table public.direct_messages add column activity public.call_activity;
alter table public.community_messages add column activity public.call_activity;

alter table public.call_groups enable row level security;
alter table public.group_messages enable row level security;
revoke all on public.call_groups,public.group_messages from public,anon,authenticated;
grant select on public.call_groups,public.group_messages to authenticated,service_role;
grant insert(room_code,sender_id,body,activity) on public.group_messages to authenticated;

create policy group_card_members on public.call_groups for select to authenticated
  using (public.is_active_social_user() and member_ids @> array[auth.uid()]);
create policy group_history_members on public.group_messages for select to authenticated
  using (exists (select 1 from public.call_groups g where g.room_code=group_messages.room_code and not g.is_direct));
create policy group_post_members on public.group_messages for insert to authenticated
  with check (sender_id=auth.uid() and exists (
    select 1 from public.call_groups g where g.room_code=group_messages.room_code and not g.is_direct
  ));

create function public.create_call_group(p_name text,p_members uuid[],p_cover integer default 0,p_direct boolean default false)
returns text language plpgsql security definer set search_path='' as $$
declare
  caller uuid := auth.uid();
  members uuid[];
  room text;
begin
  if not public.is_active_social_user() then raise exception 'ACTIVE_ACCOUNT_REQUIRED'; end if;
  select array_agg(distinct u order by u) into members from unnest(array_append(p_members,caller)) u;
  if cardinality(members) < 2 or cardinality(members) <> (
    select count(*) from public.profiles p where p.id = any(members) and p.status='active'
  ) then raise exception 'INVALID_MEMBERS'; end if;
  if p_direct then
    if cardinality(members) <> 2 then raise exception 'INVALID_PAIR'; end if;
    perform pg_advisory_xact_lock(hashtextextended(members::text, 0));
    select room_code into room from public.call_groups where member_ids=members and is_direct;
    if found then return room; end if;
  end if;
  room := 'FKT-' || upper(replace(gen_random_uuid()::text,'-',''));
  insert into public.call_rooms(code,is_private,created_by) values(room,true,caller);
  insert into public.call_groups(room_code,owner_id,name,cover,member_ids,is_direct)
    values(room,caller,case when p_direct then 'Conversa privada' else btrim(p_name) end,p_cover,members,p_direct);
  return room;
end; $$;

create function public.edit_call_group(p_room text,p_cover integer,p_add uuid[] default '{}')
returns void language plpgsql security definer set search_path='' as $$
declare members uuid[];
begin
  if not public.is_active_social_user() then raise exception 'ACTIVE_ACCOUNT_REQUIRED'; end if;
  select member_ids into members from public.call_groups
    where room_code=p_room and owner_id=auth.uid() and not is_direct for update;
  if not found then raise exception 'OWNER_REQUIRED'; end if;
  if exists (select 1 from unnest(p_add) u where not exists(
    select 1 from public.profiles p where p.id=u and p.status='active'
  )) then raise exception 'INVALID_MEMBERS'; end if;
  update public.call_groups set cover=p_cover,
    member_ids=array(select distinct u from unnest(members || p_add) u order by u)
    where room_code=p_room;
end; $$;

create function public.my_call_groups()
returns table(room_code text,owner_id uuid,name text,cover smallint,member_ids uuid[],is_direct boolean,live_ids uuid[],last_message timestamptz)
language sql stable security definer set search_path='' as $$
  select g.room_code,g.owner_id,g.name,g.cover,g.member_ids,g.is_direct,
    array(select m.user_id from public.call_room_members m
          where m.room_code=g.room_code and m.user_id=any(g.member_ids)
          and m.seen_at>now()-interval '90 seconds' order by m.seen_at desc),
    (select max(msg.created_at) from public.group_messages msg where msg.room_code=g.room_code)
  from public.call_groups g
  where public.is_active_social_user() and g.member_ids @> array[auth.uid()]
  order by g.created_at desc;
$$;
revoke all on function public.create_call_group(text,uuid[],integer,boolean),
  public.edit_call_group(text,integer,uuid[]), public.my_call_groups() from public,anon;
grant execute on function public.create_call_group(text,uuid[],integer,boolean),
  public.edit_call_group(text,integer,uuid[]), public.my_call_groups() to authenticated;

-- Reactions inherit the original message's visibility through its RLS policy.
create table public.message_hearts(
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  direct_id uuid references public.direct_messages(id) on delete cascade,
  community_id uuid references public.community_messages(id) on delete cascade,
  group_id uuid references public.group_messages(id) on delete cascade,
  message_id uuid generated always as (coalesce(direct_id,community_id,group_id)) stored,
  check (num_nonnulls(direct_id,community_id,group_id)=1),
  primary key(message_id,user_id)
);
alter table public.message_hearts enable row level security;
revoke all on public.message_hearts from public,anon,authenticated;
grant select,delete on public.message_hearts to authenticated;
grant insert(direct_id,community_id,group_id) on public.message_hearts to authenticated;
create policy see_hearts on public.message_hearts for select to authenticated using (
  exists(select 1 from public.direct_messages where id=direct_id)
  or exists(select 1 from public.community_messages where id=community_id)
  or exists(select 1 from public.group_messages where id=group_id)
);
create policy give_heart on public.message_hearts for insert to authenticated with check (
  user_id=auth.uid() and (
    exists(select 1 from public.direct_messages where id=direct_id)
    or exists(select 1 from public.community_messages where id=community_id)
    or exists(select 1 from public.group_messages where id=group_id)
  )
);
create policy take_heart on public.message_hearts for delete to authenticated using (user_id=auth.uid());

alter publication supabase_realtime add table public.call_groups,public.group_messages;
