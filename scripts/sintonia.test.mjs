import test from 'node:test'
import assert from 'node:assert/strict'
import {
  QUESTION_PACKS,
  ROUNDS,
  VOTE_MS,
  REVEAL_MS,
  create,
  emptyPrivate,
  emptyState,
  expire,
  move,
  sync,
  parseEngine,
  parseMove,
  parsePrivate,
  parseState,
} from '../src/games/sintonia.ts'
import { shiftGameDeadlines } from '../src/games/recovery.ts'

const members = (n) => Array.from({ length: n }, (_, i) => ({ identity: 'p' + i, name: 'Pessoa ' + i }))
const game = (n = 3) => create('host', members(n), 1_000)
const online = (...seats) => new Set(seats.map((n) => 'p' + n))
const vote = (e, seat, choice, now = e.state.turnExpiresAt - 1_000) =>
  move(e, 'p' + seat, { type: 'vote', choice }, now)
const advance = (e) => expire(e, e.state.turnExpiresAt)
const scores = (e) => e.state.players.map((p) => p.score)
const wire = (v) => JSON.parse(JSON.stringify(v))
const verify = (e) => {
  assert.deepEqual(parseState(wire(e.state)), e.state)
  assert.deepEqual(parseEngine(wire(e)), e)
  for (const secret of Object.values(e.secrets)) assert.deepEqual(parsePrivate(wire(secret)), secret)
}

test('64 distinct, short prompts with two different choices and one topic per round', () => {
  const cards = QUESTION_PACKS.flat()
  assert.ok(QUESTION_PACKS.length >= ROUNDS)
  assert.ok(cards.length >= 64)
  assert.equal(new Set(cards.map(([q]) => q)).size, cards.length)
  for (const [question, a, b] of cards) {
    assert.ok(question.endsWith('?') && question.length <= 65, question)
    assert.ok(a && b && a !== b && Math.max(a.length, b.length) <= 32, question)
  }
  for (let i = 0; i < 16; i++) {
    const e = game()
    const packs = e.deck.map(({ prompt }) =>
      QUESTION_PACKS.findIndex((pack) => pack.some(([q]) => q === prompt)),
    )
    assert.equal(packs.length, 7)
    assert.equal(new Set(packs).size, 7)
    assert.ok(!packs.includes(-1))
    assert.deepEqual(e.state.question, e.deck[0])
    const publicPacket = JSON.stringify(e.state)
    for (const { prompt } of e.deck.slice(1)) assert.ok(!publicPacket.includes(prompt))
  }
})

test('lobby, stable controller outside seats, bounds, duplicate identities and unsafe names', () => {
  const lobby = { state: emptyState('host', 9), secrets: {}, deck: [] }
  verify(lobby)
  assert.equal(expire(lobby, 2_000), lobby)
  assert.equal(sync(lobby, new Set(), 2_000), lobby)
  assert.throws(() => vote(lobby, 0, 1, 2_000), /acabou/)
  for (const n of [0, 2, 16]) assert.throws(() => game(n), /3 a 15/)
  for (const bad of [
    null,
    { identity: 'p0', name: 'Duplicado' },
    { identity: '', name: 'Sem id' },
    { identity: '__proto__', name: 'Teste' },
    { identity: 'constructor', name: 'Teste' },
    { identity: 'p3', name: '\n' },
    { identity: 'p3', name: 'x'.repeat(81) },
  ])
    assert.throws(() => create('host', [...members(2), bad]), /participantes/)
  for (const time of [NaN, -1, Infinity, Number.MAX_SAFE_INTEGER])
    assert.throws(() => create('host', members(3), time), /relógio/)
  const people = [...members(2), { identity: 'p2', name: 'João 🥝', choice: 0, score: 500 }]
  const e = create('host', people, 0)
  assert.equal(e.state.players[2].name, 'João 🥝')
  assert.deepEqual(scores(e), [0, 0, 0])
  assert.equal('choice' in e.state.players[2], false)
  assert.throws(() => move(e, 'host', { type: 'vote', choice: 0 }, 10), /assistindo/)
  verify(e)
})

test('three simultaneous voters see the same question and no one else’s choice until reveal', () => {
  const initial = game()
  const snapshot = wire(initial)
  const left = vote(initial, 0, 0)
  const right = vote(initial, 0, 1)
  assert.deepEqual(initial, snapshot)
  assert.deepEqual(left.state, right.state)
  assert.equal(left.state.turnExpiresAt, 19_000)
  assert.deepEqual(left.state.voted, ['p0'])
  assert.equal(left.state.result, null)
  assert.deepEqual(left.secrets.p0, { stepId: initial.state.stepId, choice: 0 })
  assert.deepEqual(left.secrets.p1, emptyPrivate)
  assert.deepEqual(left.secrets.p2, emptyPrivate)
  assert.doesNotMatch(JSON.stringify(left.state), /"(choice|secrets|deck|votes|majority)":/)
  assert.throws(() => vote(left, 0, 0), /já foi registrado/)
  assert.throws(() => vote(left, 0, 1), /já foi registrado/)
  assert.throws(() => vote(left, 4, 1), /assistindo/)
  const second = vote(left, 1, 1)
  assert.equal(second.state.stepId, initial.state.stepId)
  assert.deepEqual(scores(second), [0, 0, 0])
  assert.deepEqual(second.secrets.p0, left.secrets.p0)
  const reveal = vote(second, 2, 1)
  assert.equal(reveal.state.phase, 'reveal')
  assert.notEqual(reveal.state.stepId, initial.state.stepId)
  assert.deepEqual(reveal.state.result, { votes: [['p0'], ['p1', 'p2']], majority: 1 })
  assert.deepEqual(scores(reveal), [0, 1, 1])
  assert.equal(reveal.state.turnExpiresAt, 18_000 + REVEAL_MS)
  for (const secret of Object.values(reveal.secrets)) assert.deepEqual(secret, emptyPrivate)
  assert.throws(() => vote(reveal, 0, 1), /acabou/)
  const next = advance(reveal)
  assert.equal(next.state.turnExpiresAt, reveal.state.turnExpiresAt + VOTE_MS)
  assert.equal(next.state.phase, 'playing')
  assert.deepEqual(next.state.question, next.deck[1])
  assert.deepEqual(next.state.voted, [])
  assert.equal(next.state.result, null)
  assert.notEqual(next.state.stepId, reveal.state.stepId)
  assert.notEqual(next.state.stepId, left.secrets.p0.stepId)
  assert.deepEqual(scores(next), [0, 1, 1])
  for (const e of [left, second, reveal, next]) verify(e)
})

test('15 seats play seven rounds with auto-reveal, a unique champion and immutable final score', () => {
  let e = game(15)
  const steps = new Set()
  for (let round = 1; round <= ROUNDS; round++) {
    const { stepId, turnExpiresAt } = e.state
    assert.equal(e.state.round, round)
    assert.equal(e.state.phase, 'playing')
    steps.add(stepId)
    for (let seat = 14; seat >= 0; seat--) {
      assert.equal(e.state.stepId, stepId)
      // p0 always joins the majority, the other fourteen alternate sides.
      e = vote(e, seat, seat === 0 ? 0 : (seat + round) % 2, turnExpiresAt - 1)
      verify(e)
    }
    assert.equal(e.state.phase, 'reveal')
    assert.equal(e.state.result.majority, 0)
    assert.equal(e.state.result.votes[0].length, 8)
    assert.equal(e.state.result.votes[1].length, 7)
    assert.equal(e.state.players[0].score, round)
    assert.equal(e.state.turnExpiresAt, turnExpiresAt - 1 + 5_000)
    steps.add(e.state.stepId)
    e = advance(e)
  }
  assert.equal(steps.size, 14)
  assert.deepEqual(e.state.winners, ['p0'])
  assert.equal(e.state.phase, 'finished')
  assert.equal(e.state.finishReason, 'completed')
  assert.equal(e.state.turnExpiresAt, 0)
  assert.equal(e.deck.length, 0)
  assert.equal(expire(e), e)
  assert.equal(sync(e, new Set()), e)
  assert.throws(() => vote(e, 0, 1, Date.now()), /acabou/)
  verify(e)
})

test('a tie scores only the voters; abstentions and late votes never score', () => {
  const e = vote(vote(game(), 0, 1), 1, 0)
  assert.equal(expire(e, e.state.turnExpiresAt - 1), e)
  assert.throws(() => vote(e, 2, 0, e.state.turnExpiresAt), /acabou/)
  assert.throws(() => vote(e, 2, 0, e.state.turnExpiresAt + 50), /acabou/)
  const reveal = advance(e)
  assert.equal(reveal.state.result.majority, null)
  assert.deepEqual(scores(reveal), [1, 1, 0])
  assert.equal(expire(reveal, reveal.state.turnExpiresAt - 1), reveal)
  const next = advance(reveal)
  const one = advance(vote(next, 2, 0))
  assert.equal(one.state.result.majority, 0)
  assert.deepEqual(scores(one), [1, 1, 1])
  verify(reveal)
  verify(one)
})

test('idle room advances without clicks, with no winner if everyone abstains', () => {
  let e = game()
  for (let round = 1; round <= 7; round++) {
    assert.equal(e.state.round, round)
    e = advance(e)
    assert.deepEqual(e.state.result, { votes: [[], []], majority: null })
    assert.deepEqual(scores(e), [0, 0, 0])
    verify(e)
    e = advance(e)
  }
  assert.equal(e.state.phase, 'finished')
  assert.deepEqual(e.state.winners, [])
  verify(e)
})

test('an even split awards everyone and a final tie includes all leaders', () => {
  let e = game(4)
  for (let round = 1; round <= 7; round++) {
    for (let i = 0; i < 4; i++) e = vote(e, i, i % 2)
    assert.equal(e.state.result.majority, null)
    assert.deepEqual(scores(e), [round, round, round, round])
    e = advance(e)
  }
  assert.deepEqual(e.state.winners, ['p0', 'p1', 'p2', 'p3'])
  verify(e)
  assert.equal(parseState({ ...e.state, winners: ['p0'] }), null)
})

test('a departing voter retracts the unpublished choice; newcomers wait for the next game', () => {
  const e = vote(vote(game(4), 0, 0), 1, 1)
  assert.equal(sync(e, online(0, 1, 2, 3, 4), 18_200), e)
  const next = sync(e, online(1, 2, 3, 4), 18_200)
  assert.deepEqual(e.state.voted, ['p0', 'p1'])
  assert.deepEqual(next.state.voted, ['p1'])
  assert.equal(next.state.players[0].away, true)
  assert.equal(next.state.stepId, e.state.stepId)
  assert.deepEqual(next.secrets.p0, emptyPrivate)
  assert.equal(sync(next, online(0, 1, 2, 3, 4)), next)
  assert.throws(() => vote(next, 0, 0), /assistindo/)
  assert.throws(() => vote(next, 4, 0), /assistindo/)
  const reveal = vote(vote(next, 2, 0), 3, 1)
  assert.deepEqual(reveal.state.result, { votes: [['p2'], ['p1', 'p3']], majority: 1 })
  assert.deepEqual(scores(reveal), [0, 1, 0, 1])
  verify(next)
  verify(reveal)
})

test('last abstainer leaving reveals immediately; a published vote remains after departure', () => {
  const e = vote(vote(vote(vote(game(5), 0, 0), 1, 0), 2, 1), 3, 1)
  const reveal = sync(e, online(0, 1, 2, 3), 18_200)
  assert.equal(reveal.state.phase, 'reveal')
  assert.equal(reveal.state.turnExpiresAt, 23_200)
  const smaller = sync(reveal, online(0, 1, 2), 18_400)
  assert.deepEqual(smaller.state.result, reveal.state.result)
  assert.deepEqual(scores(smaller), [1, 1, 1, 1, 0])
  assert.equal(smaller.state.turnExpiresAt, reveal.state.turnExpiresAt)
  let next = advance(smaller)
  while (next.state.phase !== 'finished') next = advance(next)
  assert.deepEqual(next.state.winners, ['p0', 'p1', 'p2'])
  verify(smaller)
  verify(next)
})

test('below three active seats closes immediately, without exposing a partial ballot or crowning a winner', () => {
  const partial = vote(game(), 1, 0)
  for (const e of [partial, advance(partial)]) {
    const end = sync(e, online(0, 1), e.state.turnExpiresAt - 3)
    assert.equal(end.state.phase, 'finished')
    assert.equal(end.state.finishReason, 'not-enough-players')
    assert.deepEqual(end.state.result, e.state.result)
    assert.equal(end.state.turnExpiresAt, 0)
    assert.deepEqual(end.state.winners, [])
    for (const secret of Object.values(end.secrets)) assert.deepEqual(secret, emptyPrivate)
    verify(end)
  }
})

test('the wire accepts only a two-way vote and one private receipt, never identity or command overrides', () => {
  const e = game()
  for (const choice of [0, 1]) {
    const m = { type: 'vote', choice },
      secret = { choice, stepId: e.state.stepId }
    assert.deepEqual(parseMove(m), m)
    assert.deepEqual(parsePrivate(secret), secret)
  }
  assert.deepEqual(parsePrivate({ choice: null, stepId: '' }), emptyPrivate)
  for (const choice of ['0', -1, 2, 0.25, NaN, Infinity, true, null, [], {}]) {
    const action = { type: 'vote', choice }
    assert.equal(parseMove(action), null)
    assert.throws(() => move(e, 'p0', action, 2_000), /duas opções/)
    assert.equal(parsePrivate({ stepId: e.state.stepId, choice }), null)
  }
  for (const packet of [
    null,
    false,
    [],
    {},
    'vote',
    { type: 'expire' },
    { type: 'reset', choice: 1 },
    { type: 'vote', choice: 1, who: 'p1' },
    { type: 'vote', choice: 0, score: 100 },
  ]) {
    assert.equal(parseMove(packet), null)
    assert.equal(parsePrivate(packet), null)
  }
  assert.equal(parsePrivate({ stepId: '', choice: 0 }), null)
  assert.equal(parsePrivate({ stepId: 'bad', choice: 0 }), null)
  assert.equal(parsePrivate({ stepId: e.state.stepId, choice: 0, secrets: {} }), null)
  assert.equal(parsePrivate({ stepId: '__proto__', choice: 1 }), null)
  assert.throws(() => move(e, '__proto__', { type: 'vote', choice: 0 }, 2_000), /assistindo/)
  assert.throws(() => move(e, 'p0', { type: 'vote', choice: 0 }, NaN), /relógio/)
})

test('public state rejects leaked data, forged identities, scores, phases and impossible deadlines', () => {
  const e = vote(game(), 0, 0)
  const { state: s } = e
  const [a, b, c] = s.players
  for (const patch of [
    { controllerIdentity: 'constructor' },
    { gameId: '' },
    { gameId: 'id' },
    { stepId: '' },
    { stepId: 'id' },
    { stepId: s.gameId },
    { revision: -1 },
    { revision: 0.5 },
    { turnExpiresAt: 0 },
    { turnExpiresAt: Infinity },
    { phase: 'finished' },
    { phase: 'reveal' },
    { phase: 'unknown' },
    { round: 0 },
    { round: 8 },
    { players: [a, b] },
    { players: [a, b, b] },
    { players: [a, null, c] },
    { players: [a, b, { ...c, away: true }] },
    { players: [a, { ...b, identity: '__proto__' }, c] },
    { players: [a, { ...b, choice: 0 }, c] },
    { players: [a, b, { ...c, score: 1 }] },
    { players: [a, b, { ...c, score: -1 }] },
    { players: [a, b, { ...c, away: 'false' }] },
    { players: [a, b, { ...c, name: 'x'.repeat(81) }] },
    { winners: ['p1'] },
    { voted: ['p0', 'p0'] },
    { voted: ['host'] },
    { voted: ['p0', 'p1', 'p2'] },
    { finishReason: 'completed' },
    { question: null },
    { question: { prompt: 'x', options: ['1', '2'] } },
    { question: { ...s.question, options: [] } },
    { question: { ...s.question, choice: 0 } },
    { result: { votes: [['p0'], []], majority: 0 } },
    { votes: [['p0'], []] },
    { deck: e.deck },
    { secrets: e.secrets },
  ])
    assert.equal(parseState({ ...s, ...patch }), null, JSON.stringify(patch))
  assert.equal(parseState({ ...emptyState('host'), voted: ['p0'] }), null)
  assert.equal(parseState({ ...emptyState('host'), question: s.question }), null)
  for (const junk of [null, 0, '', [], {}, new Map(), true, Symbol('x')]) {
    assert.equal(parseState(junk), null)
    assert.equal(parseEngine(junk), null)
  }
})

test('a reveal must match the voters, majority, and awarded points exactly', () => {
  const e = vote(vote(vote(game(), 0, 0), 1, 0), 2, 1)
  const { state: s } = e
  for (const result of [
    null,
    {},
    { votes: [], majority: null },
    { votes: [[1], ['p1', 'p2']], majority: 1 },
    { ...s.result, majority: 1 },
    { ...s.result, majority: null },
    { votes: [['p0', 'p1'], ['p0']], majority: 0 },
    { votes: [['p0'], ['p1']], majority: null },
    { votes: [['p0', 'p1'], ['host']], majority: 0 },
    { votes: [['p0', 'p2'], ['p1']], majority: 0 },
    { ...s.result, secret: e.secrets },
  ])
    assert.equal(parseState({ ...s, result }), null)
  const broken = wire(s)
  broken.players[1].score = 0
  assert.equal(parseState(broken), null)
  assert.equal(
    parseState({
      ...s,
      phase: 'finished',
      finishReason: 'completed',
      turnExpiresAt: 0,
      winners: ['p0', 'p1'],
    }),
    null,
  )
})

test('recovery keeps votes private across handoff and rejects tampered authority checkpoints', () => {
  const original = vote(game(), 0, 1)
  const checkpoint = shiftGameDeadlines(wire(original), 4_500)
  checkpoint.state.controllerIdentity = 'new-host'
  checkpoint.state.revision++
  const restored = parseEngine(checkpoint)
  assert.equal(restored.state.turnExpiresAt, 23_500)
  assert.deepEqual(restored.secrets.p0, original.secrets.p0)
  assert.throws(() => vote(restored, 0, 0), /já foi registrado/)
  const end = vote(vote(restored, 1, 0), 2, 1)
  assert.deepEqual(end.state.result, { votes: [['p1'], ['p0', 'p2']], majority: 1 })
  assert.deepEqual(scores(end), [1, 0, 1])
  verify(end)
  for (const corrupt of [
    (e) => {
      e.deck = []
    },
    (e) => {
      e.deck[3] = e.deck[5]
    },
    (e) => {
      e.deck[2].prompt = 'Outra pergunta'
    },
    (e) => {
      e.deck[0].options.reverse()
    },
    (e) => {
      e.state.voted = []
    },
    (e) => {
      e.state.winners = ['p1']
    },
    (e) => {
      e.secrets.p0 = { choice: null, stepId: '' }
    },
    (e) => {
      e.secrets.p0.stepId = 'antiga'
    },
    (e) => {
      e.secrets.p0.choice = 2
    },
    (e) => {
      e.secrets.p2 = e.secrets.p0
    },
    (e) => {
      delete e.secrets.p1
    },
    (e) => {
      e.secrets.host = e.secrets.p0
    },
    (e) => {
      e.secrets = null
    },
  ]) {
    const bad = wire(original)
    corrupt(bad)
    assert.equal(parseEngine(bad), null)
    assert.throws(() => vote(bad, 1, 0), /sincronia/)
  }
})

test('15 long names and identities fit in a reliable public packet even in a final 15-way tie', () => {
  const seats = members(15).map(({ identity }) => ({
    identity: identity.padEnd(128, 'x'),
    name: '茶'.repeat(80),
  }))
  let e = create('host', seats, 0)
  for (let i = 0; i < ROUNDS; i++) {
    for (const { identity } of seats)
      e = move(e, identity, { type: 'vote', choice: 1 }, e.state.turnExpiresAt - 500)
    e = advance(e)
  }
  assert.equal(e.state.winners.length, 15)
  const packet = JSON.stringify({ type: 'state', state: e.state, epoch: 3, clockAt: Date.now() })
  assert.ok(Buffer.byteLength(packet) < 15 * 1024)
  verify(e)
})
