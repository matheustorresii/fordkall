// Disposable local PostgreSQL only. No production secrets, users or rooms.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
const bin = process.env.FK_POSTGRES_BIN || '/opt/homebrew/opt/postgresql@17/bin'
assert.ok(
  existsSync(join(bin, 'initdb')),
  'Set FK_POSTGRES_BIN to a local PostgreSQL installation',
)
const dir = mkdtempSync(join(tmpdir(), 'fordkall-session-db-'))
const run = (name, args, input) => {
  const result = spawnSync(join(bin, name), args, {
    input,
    encoding: 'utf8',
    timeout: 30000,
  })
  assert.equal(result.status, 0, `${name}: ${result.stderr || result.stdout}`)
  return result.stdout
}
const psqlArgs = (database) => [
  '-X', '-h', dir, '-p', '65438', '-U', 'postgres', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q',
]
const sql = (input, database = 'postgres') => run('psql', psqlArgs(database), input)

async function testConcurrentTables(groupsSql) {
  const a = { user: randomUUID(), session: randomUUID() }
  const b = { user: randomUUID(), session: randomUUID() }
  const poker = 'ford-kall.poker.v2'
  const odin = 'ford-kall.odin.v1'
  const participation = 'ford-kall.game-participation.v1'
  const login = ({ user }) => `set role authenticated; select set_config('request.jwt.claim.sub','${user}',false);`
  const claim = (room, topic, who) => `select public.claim_game_checkpoint('${room}','${topic}','${who.session}');`
  const checkpoint = (room, topic, who, revision, gameId, epoch = 1, privateState = { secrets: {} }) => {
    const state = { controllerIdentity: who.user, revision, gameId, phase: gameId ? 'playing' : 'lobby' }
    return `public.save_game_checkpoint('${room}','${topic}','${who.session}',${epoch},
      '${JSON.stringify(state)}','${JSON.stringify(privateState)}')`
  }
  const save = (...args) => `select ${checkpoint(...args)};`
  groupsSql(`insert into auth.users(id,email,raw_user_meta_data) values
    ('${a.user}','table-a@fordkall.invalid','{"display_name":"Table A"}'),
    ('${b.user}','table-b@fordkall.invalid','{"display_name":"Table B"}');`)

  const writer = (name, who, statement) => {
    const child = spawn(join(bin, 'psql'), psqlArgs('ford_groups'), {
      stdio: ['pipe', 'ignore', 'pipe'], timeout: 15000,
    })
    let error = ''
    child.stderr.on('data', chunk => { error += chunk })
    const done = new Promise(resolve => child.once('close', status => resolve({ status, error })))
    child.stdin.write(`set application_name = '${name}'; ${login(who)} begin; ${statement}\n`)
    return { child, done }
  }
  // Observe actual server state instead of assuming a sleep is long enough to make two calls overlap.
  const waitFor = async (writer, condition) => {
    const deadline = Date.now() + 5000
    while (!groupsSql(`select 'observed' where exists (${condition});`).includes('observed')) {
      const ended = await Promise.race([writer.done, delay(20)])
      assert.ok(!ended, `Expected a pending write. PostgreSQL finished early: ${JSON.stringify(ended)}`)
      assert.ok(Date.now() < deadline, `No overlapping PostgreSQL transactions: ${condition}`)
    }
  }
  for (const commit of [true, false]) {
    const room = commit ? 'FK-TEST-COMMIT' : 'FK-TEST-ROLLBACK'
    groupsSql(`
      insert into public.call_rooms(code,is_private,created_by) values ('${room}',false,'${a.user}');
      insert into public.livekit_token_issuances(user_id,room_name,connection_succeeded,room_seen_at)
        values ('${a.user}','${room}',true,now()),('${b.user}','${room}',true,now());
      ${login(a)} ${claim(room, poker, a)}
      ${login(b)} ${claim(room, odin, b)} ${save(room, odin, b, 0, '')}
    `)
    const first = writer('table_a', a, save(room, poker, a, 1, randomUUID()))
    let second
    try {
      await waitFor(first, `select 1 from pg_stat_activity where application_name='table_a'
        and state='idle in transaction' and query like '%save_game_checkpoint%'`)
      second = writer('table_b', b, save(room, odin, b, 1, randomUUID()))
      second.child.stdin.end('commit;\n')
      await waitFor(second, `select 1 from pg_stat_activity a, pg_stat_activity b
        where a.application_name='table_a' and b.application_name='table_b'
          and a.pid = any(pg_blocking_pids(b.pid))`)
    } finally {
      first.child.stdin.end(commit ? 'commit;\n' : 'rollback;\n')
    }
    const [left, right] = await Promise.all([first.done, second.done])
    assert.equal(left.status, 0, left.error)
    if (commit) {
      assert.notEqual(right.status, 0)
      assert.match(right.error, /GAME_TABLE_BUSY/)
    } else assert.equal(right.status, 0, right.error)
    const active = groupsSql(`select topic from public.room_game_checkpoints
      where room_code='${room}' and public_state->>'gameId' <> '';`)
    assert.ok(active.includes(commit ? poker : odin))
    assert.ok(!active.includes(commit ? odin : poker))
  }

  const room = 'FK-TEST-COMMIT'
  const nextHand = randomUUID()
  const attempt = checkpoint(room, odin, b, 1, randomUUID())
  groupsSql(`
    ${login(a)} ${save(room, poker, a, 2, nextHand)}
    ${login(b)} ${claim(room, participation, b)} ${save(room, participation, b, 1, '')}
    reset role;
    update public.room_game_checkpoints set lease_until=now()-interval '1 second'
      where room_code='${room}' and topic='${poker}';
    ${login(b)}
    do $$ begin
      perform ${attempt};
      raise exception 'A disconnected table lost its seat before recovery';
    exception when raise_exception then if sqlerrm <> 'GAME_TABLE_BUSY' then raise; end if; end $$;
    ${claim(room, poker, b)} ${save(room, poker, b, 3, nextHand, 2)}
    ${save(room, poker, b, 4, '', 2)}
    select ${attempt};
    reset role;
    update public.room_game_checkpoints set expires_at=now()-interval '1 second'
      where room_code='FK-TEST-ROLLBACK' and topic='${odin}';
    ${login(a)} ${save('FK-TEST-ROLLBACK', poker, a, 1, randomUUID())}
  `)
  console.log('PASS two PostgreSQL writers, commit, rollback, isolated rooms, hand change, takeover, reset and expiry')

  // Even a successful LiveKit connection must not grant access after membership is lost.
  const outsider = { user: randomUUID(), session: randomUUID() }
  const group = groupsSql(`${login(a)}
    select public.create_call_group('Turma de teste', array['${b.user}'::uuid], 0, false);
  `).match(/FKT-[0-9A-F]{32}/)?.[0]
  assert.ok(group, 'No protected room created')
  const privateState = {
    secrets: { [a.user]: ['AS', 'AH'], [b.user]: ['KS', 'KH'] },
    authority: { deck: ['2S', '2H'] },
  }
  groupsSql(`
    insert into auth.users(id,email,raw_user_meta_data)
      values ('${outsider.user}','table-c@fordkall.invalid','{"display_name":"Table C"}');
    insert into public.livekit_token_issuances(user_id,room_name,connection_succeeded,room_seen_at)
      values ('${a.user}','${group}',true,now()), ('${b.user}','${group}',true,now()),
             ('${outsider.user}','${group}',true,now());
    ${login(a)} ${claim(group, poker, a)} ${save(group, poker, a, 1, randomUUID(), 1, privateState)}
    do $$ declare checkpoint jsonb; begin
      checkpoint := public.list_game_checkpoints('${group}','${a.session}')->0;
      if checkpoint->'payload' is distinct from '${JSON.stringify(privateState)}'::jsonb
        then raise exception 'Group controller lost its private deck'; end if;
    end $$;
    ${login(b)}
    do $$ declare checkpoint jsonb; begin
      checkpoint := public.list_game_checkpoints('${group}','${b.session}')->0;
      if checkpoint->'ownPrivate' is distinct from '["KS","KH"]'::jsonb
        or checkpoint->'payload' is distinct from 'null'::jsonb
        then raise exception 'Group member must only receive their own hand'; end if;
    end $$;
    ${login(outsider)}
    do $$ begin
      perform public.list_game_checkpoints('${group}','${outsider.session}');
      raise exception 'A LiveKit record alone allowed a non-member to read the table';
    exception when raise_exception then if sqlerrm <> 'GAME_ROOM_REQUIRED' then raise; end if; end $$;
  `)
  console.log('PASS protected room, private deck, individual hands and non-member rejection with a LiveKit record')
}

function testLargeTables(groupsSql) {
  const a = randomUUID(), b = randomUUID()
  const first = randomUUID(), next = randomUUID()
  const topics = [
    'poker.v2', 'coup.v2', 'truco-mineiro.v3', 'codenames.v3', 'ito.v4',
    'the-mind.v2', 'exploding-kiwi.v2', 'gartic.v1', 'impostor.v1', 'odin.v1',
    'game-participation.v1', 'viracor.v1', 'sintonia.v1',
  ].map(name => `'ford-kall.${name}'`)
  // Include the participation topic and prove each of the 13 active leases was renewed.
  const claimAll = (session, epoch) => `
    do $$ declare
      topics text[] := array[${topics}];
      topic text; value jsonb; renewed jsonb;
    begin
      foreach topic in array topics loop
        value := public.claim_game_checkpoint(current_setting('qa.room'),topic,'${session}');
        if value->>'owns' is distinct from 'true' or value->>'epoch' is distinct from '${epoch}'
          then raise exception 'Failed to claim % for epoch ${epoch}', topic; end if;
      end loop;
      renewed := public.renew_game_checkpoints(current_setting('qa.room'),'${session}',topics);
      if (select count(distinct item->>'topic') from jsonb_array_elements(renewed) item
          where item->>'topic'=any(topics) and (item->>'leaseUntil')::timestamptz>now()) <> 13
        then raise exception 'Incomplete lease renewal'; end if;
      begin
        -- A duplicate keeps every topic valid while exceeding the maximum batch size.
        perform public.renew_game_checkpoints(current_setting('qa.room'),'${session}',array_append(topics,topics[1]));
        raise exception '14 leases accepted';
      exception when raise_exception then if sqlerrm <> 'INVALID_GAME_TOPIC' then raise; end if; end;
    end $$;`
  groupsSql(`
    insert into auth.users(id,email,raw_user_meta_data) values
      ('${a}','large-a@fordkall.invalid','{"display_name":"Large A"}'),
      ('${b}','large-b@fordkall.invalid','{"display_name":"Large B"}');`)
  for (const kind of ['viracor', 'sintonia']) {
    const topic = `ford-kall.${kind}.v1`
    const state = { controllerIdentity: a, gameId: randomUUID(), phase: 'playing', revision: 1 }
    const secrets = kind === 'viracor'
      ? { [a]: { hand: [{ id: 'v0', color: 'red', value: 0 }] }, [b]: { hand: [{ id: 'v1', color: 'red', value: 1 }] } }
      : { [a]: { stepId: 'round-1', choice: 0 }, [b]: { stepId: 'round-1', choice: 1 } }
    const payload = { secrets, authority: { state, secrets, deck: ['unrevealed'] } }
    groupsSql(`
      set role authenticated;
      select set_config('request.jwt.claim.sub','${a}',false);
      select set_config('qa.room',public.create_call_group('Mesa ${kind}',array['${b}'::uuid]),false);
      insert into public.group_messages(room_code,sender_id,body,activity)
        values(current_setting('qa.room'),auth.uid(),'Vamos jogar?','${kind}');
      do $$ begin
        insert into public.group_messages(room_code,sender_id,body,activity)
          values(current_setting('qa.room'),auth.uid(),'Convite inválido','unknown');
        raise exception 'Unknown game invitation accepted';
      exception when check_violation then
        if sqlerrm not like '%call_activity_check%' then raise; end if;
      end $$;
      reset role;
      insert into public.livekit_token_issuances(user_id,room_name,connection_succeeded,room_seen_at)
        values ('${a}',current_setting('qa.room'),true,now()), ('${b}',current_setting('qa.room'),true,now());
      set role authenticated;
      ${claimAll(first, 1)}
      do $$ begin
        perform public.claim_game_checkpoint(current_setting('qa.room'),'ford-kall.unknown.v1','${first}');
        raise exception 'Unknown game topic accepted';
      exception when raise_exception then if sqlerrm <> 'INVALID_GAME_TOPIC' then raise; end if; end $$;
      select public.save_game_checkpoint(current_setting('qa.room'),'${topic}','${first}',1,
        '${JSON.stringify(state)}','${JSON.stringify(payload)}');
      select set_config('request.jwt.claim.sub','${b}',false);
      do $$ declare value jsonb; begin
        if not exists(select from public.group_messages where room_code=current_setting('qa.room') and activity='${kind}')
          then raise exception 'Missing ${kind} invitation'; end if;
        value := public.claim_game_checkpoint(current_setting('qa.room'),'${topic}','${next}');
        if value->>'owns' is distinct from 'false' or value->'payload' is distinct from 'null'::jsonb
          or value->'ownPrivate' is distinct from '${JSON.stringify(secrets[b])}'::jsonb
          then raise exception 'Incorrect ${kind} private data for a participant'; end if;
      end $$;
      reset role;
      update public.room_game_checkpoints set lease_until=now()-interval '1 second'
        where room_code=current_setting('qa.room');
      set role authenticated;
      ${claimAll(next, 2)}
      do $$ declare value jsonb; begin
        select item into value from jsonb_array_elements(public.list_game_checkpoints(current_setting('qa.room'),'${next}')) item
          where item->>'topic'='${topic}';
        if value->'state' is distinct from '${JSON.stringify(state)}'::jsonb
          or value->'payload' is distinct from '${JSON.stringify(payload)}'::jsonb
          then raise exception 'Incomplete ${kind} recovery'; end if;
        perform public.save_game_checkpoint(current_setting('qa.room'),'${topic}','${next}',2,
          value->'state' || jsonb_build_object('revision',2,'controllerIdentity',auth.uid()),value->'payload');
      end $$;
    `)
    console.log('PASS', kind, 'invitation, private state, recovery, 13 leases and rejection of unknown games and excess renewals')
  }
}

let started = false
try {
  run('initdb', [
    '-D',
    join(dir, 'data'),
    '-A',
    'trust',
    '-U',
    'postgres',
    '--no-locale',
  ])
  run('pg_ctl', [
    '-D',
    join(dir, 'data'),
    '-l',
    join(dir, 'server.log'),
    '-o',
    `-h '' -k ${dir} -p 65438`,
    '-w',
    'start',
  ])
  started = true
  sql(`create role anon; create role authenticated; create role service_role; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated;
    create publication supabase_realtime;
    create table profiles(id uuid primary key,status text);
    create function is_active_social_user() returns boolean language sql stable security definer as $$ select exists(select 1 from public.profiles where id=auth.uid() and status='active') $$;
    create table call_rooms(code text primary key,is_private boolean not null,created_by uuid references profiles(id));
    create table livekit_token_issuances(id bigint primary key,user_id uuid,room_name text,connection_succeeded boolean,issued_at timestamptz default now(),room_seen_at timestamptz default now(),room_left_at timestamptz);
    insert into profiles values('11111111-1111-1111-1111-111111111111','active'),('22222222-2222-2222-2222-222222222222','active'),('33333333-3333-3333-3333-333333333333','active'),('44444444-4444-4444-4444-444444444444','active');
    insert into call_rooms values('PUBLIC',false,'11111111-1111-1111-1111-111111111111');
    insert into livekit_token_issuances(id,user_id,room_name,connection_succeeded) values(1,'11111111-1111-1111-1111-111111111111','PUBLIC',true);`)
  for (const file of [
    '20261024010000_direct_calls.sql',
    '20261024020000_game_checkpoints.sql',
    '20261024030000_game_checkpoint_clocks.sql',
    '20261103000000_odin_checkpoints.sql',
  ])
    sql(readFileSync(`supabase/migrations/${file}`, 'utf8'))
  sql(`select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333',false);
    create temporary table qa_call as select * from start_direct_call('22222222-2222-2222-2222-222222222222');
    do $$ begin if not exists(select 1 from call_rooms where code=(select room_code from qa_call) and is_private) then raise exception 'A new direct call must be private'; end if; end $$;
    do $$ begin
      begin perform start_direct_call('22222222-2222-2222-2222-222222222222'); raise exception 'Concurrent ringing allowed'; exception when raise_exception then if sqlerrm<>'CALL_BUSY' then raise; end if; end;
    end $$;
    select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
    do $$ begin
      begin perform respond_direct_call((select id from qa_call),'accept'); raise exception 'Outsider accepted a private call'; exception when raise_exception then if sqlerrm<>'CALL_NOT_FOUND' then raise; end if; end;
    end $$;
    select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
    do $$ begin if (respond_direct_call((select id from qa_call),'accept')).status<>'accepted' then raise exception 'Recipient must accept'; end if;
      begin perform respond_direct_call((select id from qa_call),'accept'); raise exception 'Second device accepted twice'; exception when raise_exception then if sqlerrm<>'CALL_ALREADY_ANSWERED' then raise; end if; end;
    end $$;
    select respond_direct_call((select id from qa_call),'end');
    insert into social_preferences(user_id,do_not_disturb) values(auth.uid(),true);
    select set_config('request.jwt.claim.sub','33333333-3333-3333-3333-333333333333',false);
    do $$ begin
      begin perform start_direct_call('22222222-2222-2222-2222-222222222222'); raise exception 'DND ignored'; exception when raise_exception then if sqlerrm<>'CALL_DO_NOT_DISTURB' then raise; end if; end;
      begin perform start_direct_call('11111111-1111-1111-1111-111111111111'); raise exception 'Busy participant rang'; exception when raise_exception then if sqlerrm<>'CALL_BUSY' then raise; end if; end;
    end $$;
    update social_preferences set do_not_disturb=false;
    create temporary table qa_expired as select * from start_direct_call('22222222-2222-2222-2222-222222222222');
    update direct_calls set expires_at=now()-interval '1 second' where id=(select id from qa_expired);
    select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
    do $$ begin if (respond_direct_call((select id from qa_expired),'accept')).status<>'missed' then raise exception 'Expired invitation joined'; end if; end $$;
    set role authenticated;
    do $$ begin
      if has_table_privilege(current_user,'public.direct_calls','insert') or has_table_privilege(current_user,'public.direct_calls','update') then raise exception 'Caller/status writable outside RPC'; end if;
      if exists(select 1 from social_preferences where user_id<>auth.uid()) then raise exception 'Private preferences exposed'; end if;
    end $$;
    reset role;

    insert into livekit_token_issuances(id,user_id,room_name,connection_succeeded) values(2,'22222222-2222-2222-2222-222222222222','PUBLIC',true);
    select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
    select claim_game_checkpoint('PUBLIC','ford-kall.poker.v2','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
    select save_game_checkpoint('PUBLIC','ford-kall.poker.v2','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',1,
      '{"gameId":"hand","revision":1,"controllerIdentity":"11111111-1111-1111-1111-111111111111","pot":200}',
      '{"secrets":{"11111111-1111-1111-1111-111111111111":["AS","AH"],"22222222-2222-2222-2222-222222222222":["KS","KH"]},"authority":{"deck":["2S","2H"]}}');
    select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
    do $$ declare value jsonb; begin
      value:=list_game_checkpoints('PUBLIC','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')->0;
      if value->'payload'<>'null'::jsonb or value->'ownPrivate'<>'["KS","KH"]' then raise exception 'Private deck/hands exposed'; end if;
      value:=claim_game_checkpoint('PUBLIC','ford-kall.poker.v2','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
      if (value->>'owns')::boolean or value->'payload'<>'null'::jsonb then raise exception 'Live authority stolen'; end if;
    end $$;
    update room_game_checkpoints set lease_until=now()-interval '1 second';
    do $$ declare value jsonb; begin
      value:=claim_game_checkpoint('PUBLIC','ford-kall.poker.v2','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
      if not (value->>'owns')::boolean or (value->>'epoch')::int<>2 or value->'payload'->'authority'->'deck'<>'["2S","2H"]' then raise exception 'Recovery lost authority/deck'; end if;
    end $$;
    select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
    do $$ begin
      begin perform save_game_checkpoint('PUBLIC','ford-kall.poker.v2','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',1,'{"revision":2,"controllerIdentity":"11111111-1111-1111-1111-111111111111"}','{"secrets":{}}'); raise exception 'Old authority overwrote new epoch'; exception when raise_exception then if sqlerrm<>'GAME_LEASE_LOST' then raise; end if; end;
    end $$;
    select claim_game_checkpoint('PUBLIC','ford-kall.odin.v1','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
    select save_game_checkpoint('PUBLIC','ford-kall.odin.v1','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',1,
      '{"gameId":"odin-hand","revision":1,"controllerIdentity":"11111111-1111-1111-1111-111111111111","center":[]}',
      '{"secrets":{"11111111-1111-1111-1111-111111111111":{"hand":["leaf-1"]},"22222222-2222-2222-2222-222222222222":{"hand":["tide-2"]}},"authority":{"aside":["sun-3"],"hands":{"11111111-1111-1111-1111-111111111111":["leaf-1"],"22222222-2222-2222-2222-222222222222":["tide-2"]}}}');
    select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
    do $$ declare value jsonb; begin
      select e into value from jsonb_array_elements(list_game_checkpoints('PUBLIC','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')) e where e->>'topic'='ford-kall.odin.v1';
      if value is null or value->'payload'<>'null'::jsonb or value->'ownPrivate'<>'{"hand":["tide-2"]}'::jsonb then raise exception 'ODIN exposed another hand or undealt cards'; end if;
      value:=claim_game_checkpoint('PUBLIC','ford-kall.odin.v1','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
      if (value->>'owns')::boolean then raise exception 'ODIN live authority stolen'; end if;
    end $$;
    update room_game_checkpoints set lease_until=now()-interval '1 second' where topic='ford-kall.odin.v1';
    do $$ declare value jsonb; begin
      value:=claim_game_checkpoint('PUBLIC','ford-kall.odin.v1','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
      if not (value->>'owns')::boolean or (value->>'epoch')::int<>2 or value->'payload'->'authority'->'aside'<>'["sun-3"]'::jsonb then raise exception 'ODIN failed to recover its private engine'; end if;
    end $$;
    select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
    do $$ begin
      begin perform save_game_checkpoint('PUBLIC','ford-kall.odin.v1','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',1,'{"revision":2,"controllerIdentity":"11111111-1111-1111-1111-111111111111"}','{"secrets":{}}'); raise exception 'ODIN old authority overwrote new epoch'; exception when raise_exception then if sqlerrm<>'GAME_LEASE_LOST' then raise; end if; end;
      begin perform claim_game_checkpoint('PUBLIC','ford-kall.not-a-game.v1','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'); raise exception 'Invalid topic accepted'; exception when raise_exception then if sqlerrm<>'INVALID_GAME_TOPIC' then raise; end if; end;
    end $$;
    select set_config('request.jwt.claim.sub','44444444-4444-4444-4444-444444444444',false);
    do $$ begin
      begin perform list_game_checkpoints('PUBLIC','dddddddd-dddd-dddd-dddd-dddddddddddd'); raise exception 'Non-member read checkpoint'; exception when raise_exception then if sqlerrm<>'GAME_ROOM_REQUIRED' then raise; end if; end;
    end $$;
    set role authenticated;
    do $$ begin if has_table_privilege(current_user,'public.room_game_checkpoints','select') then raise exception 'Raw checkpoint table exposed'; end if; end $$;
    reset role;
    set role anon;
    do $$ begin if has_function_privilege(current_user,'public.claim_game_checkpoint(text,text,uuid)','execute') or has_function_privilege(current_user,'public.start_direct_call(uuid,text)','execute') then raise exception 'Anonymous access'; end if; end $$;`)
  console.log(
    'PASS: real PostgreSQL direct calls, privacy, DND, expiry, multi-device acceptance, private checkpoints including ODIN, fenced takeover, stale writer rejection and RLS',
  )
  // Exercise the complete migration chain separately from the legacy fixture.
  sql('create database ford_groups')
  const groupsSql = (input) => sql(input, 'ford_groups')
  groupsSql(`
    alter role service_role bypassrls;
    create schema auth;
    grant usage on schema auth to authenticated, anon, service_role;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create schema realtime;
    create table realtime.messages(id uuid, extension text);
    create function realtime.topic() returns text language sql as $$ select 'test'::text $$;
    create publication supabase_realtime;
    alter default privileges in schema public grant all on tables to service_role, anon, authenticated;
  `)
  for (const file of readdirSync('supabase/migrations').filter(file => file.endsWith('.sql')).sort())
    groupsSql(readFileSync(join('supabase/migrations', file), 'utf8'))
  for (const file of ['turmas.sql', 'direct_group_calls.sql', 'direct_messages.sql']) {
    groupsSql(readFileSync(join('supabase/tests', file), 'utf8'))
    console.log('PASS', file)
  }
  await testConcurrentTables(groupsSql)
  testLargeTables(groupsSql)
} finally {
  if (started)
    run('pg_ctl', ['-D', join(dir, 'data'), '-m', 'fast', '-w', 'stop'])
  rmSync(dir, { recursive: true, force: true })
}
