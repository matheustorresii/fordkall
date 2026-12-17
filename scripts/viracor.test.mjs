import test from 'node:test'
import assert from 'node:assert/strict'
import {
  create, move, expire, sync, emptyState, emptyPrivate, parseState, parseEngine,
  parseMove, parsePrivate, canPlay, cardLabel, colors, DECK_SIZE, MAX_TURNS, TURN_MS,
} from '../src/games/viracor.ts'

const members = size => Array.from({ length: size }, (_, i) => ({ identity: 'p' + i, name: 'Pessoa ' + i }))
const pack = e => [e.state.top, ...e.deck, ...e.discard, ...Object.values(e.secrets).flatMap(s => s.hand)]
const bytes = value => Buffer.byteLength(JSON.stringify(value))
const json = value => JSON.parse(JSON.stringify(value))
const play = (e, index = 0, color) => move(e, e.state.current, {
  type: 'play', cardId: e.secrets[e.state.current].hand[index].id, color,
}, 1000)
const red = value => ['red', value]
const blue = value => ['blue', value]
const wild = ['wild', 'wild']

// Select physical cards from the real pack so fixtures also exercise checkpoint validation.
function fixed(hands, { top = red(4), direction = 1, turn = 1 } = {}) {
  const engine = create('host', members(hands.length), 0)
  const pool = pack(engine)
  const take = ([color, value]) => {
    const i = pool.findIndex(c => c.color === color && c.value === value)
    assert.ok(i >= 0)
    return pool.splice(i, 1)[0]
  }
  const s = engine.state
  s.top = take(top)
  s.color = s.top.color
  s.current = 'p0'
  s.direction = direction
  s.turn = turn
  for (const [i, cards] of hands.entries()) {
    s.players[i].count = cards.length
    engine.secrets['p' + i].hand = cards.map(take)
  }
  engine.deck = pool
  s.deckCount = pool.length
  assert.ok(parseEngine(engine))
  return engine
}

test('2 a 15 lugares, controlador espectador, 7 cartas por mão, topo numérico e 180 cartas físicas', () => {
  assert.equal(DECK_SIZE, 180)
  assert.equal(TURN_MS, 20_000)
  assert.equal(MAX_TURNS, 180)
  assert.deepEqual(parseState(emptyState('host', 17)), emptyState('host', 17))
  assert.deepEqual(parsePrivate(emptyPrivate), { hand: [] })
  for (let n = 2; n <= 15; n++) {
    const engine = create('host', members(n), 50)
    const s = engine.state
    assert.equal(s.players.length, n)
    assert.equal(s.turnExpiresAt, TURN_MS + 50)
    assert.equal(s.deckCount, 180 - 7 * n - 1)
    assert.equal(typeof s.top.value, 'number')
    assert.ok(s.players.some(p => p.identity === s.current))
    assert.ok(s.players.every(p => p.count === 7 && !p.away))
    assert.equal(engine.secrets.host, undefined)
    assert.equal(new Set(pack(engine).map(c => c.id)).size, 180)
    assert.deepEqual(parseEngine(json(engine)), engine)
    for (const { hand } of Object.values(engine.secrets)) {
      assert.equal(hand.length, 7)
      for (const card of hand) assert.ok(!JSON.stringify(s).includes(JSON.stringify(card.id)))
    }
  }
  for (const n of [0, 1, 16]) assert.throws(() => create('host', members(n)), /2 a 15/)
  for (const id of ['p0', '', '__proto__', 'constructor', ' '.repeat(129)])
    assert.throws(() => create('host', [...members(1), { identity: id, name: 'Outra pessoa' }]))
  assert.throws(() => create('', members(2)))
})

test('combina por cor, número ou ação, sem aceitar carta alheia, espectador ou turno repetido', () => {
  const e = fixed([[red(9), blue(4), blue(3)], [red(7)], [blue(5)]])
  const original = json(e)
  const [sameColor, sameNumber, invalid] = e.secrets.p0.hand
  assert.ok(canPlay(e.state, sameColor))
  assert.ok(canPlay(e.state, sameNumber))
  assert.ok(!canPlay(e.state, invalid))
  assert.throws(() => play(e, 2), /Combine/)
  assert.throws(() => move(e, 'host', { type: 'draw' }, 1), /vez/)
  assert.throws(() => move(e, 'p1', { type: 'draw' }, 1), /vez/)
  assert.throws(() => move(e, 'p0', { type: 'play', cardId: e.secrets.p1.hand[0].id }, 1), /mão/)
  const after = play(e, 1)
  assert.equal(after.state.color, 'blue')
  assert.equal(after.state.current, 'p1')
  assert.equal(after.state.players[0].count, 2)
  assert.deepEqual(after.state.top, sameNumber)
  assert.notEqual(after.state.stepId, e.state.stepId)
  assert.throws(() => move(after, 'p0', { type: 'play', cardId: sameNumber.id }, 1001))
  assert.deepEqual(e, original)
  const symbol = fixed([[blue('skip'), red(1)], [red(2)], [red(3)]], { top: red('skip') })
  assert.equal(play(symbol).state.current, 'p2')
})

test('inverter, pular, Bis e +2 respeitam o sentido e devolvem a vez nos duelos', () => {
  for (const value of ['reverse', 'skip', 'again', 'draw2']) {
    for (const direction of [1, -1]) {
      for (const n of [2, 4, 15]) {
        const hands = [[red(value), red(3)], ...Array.from({ length: n - 1 }, (_, i) => [blue(i % 10)])]
        const e = fixed(hands, { direction })
        const result = play(e)
        const steps = value === 'again' || n === 2 ? 0 : value === 'reverse' ? -1 : 2
        const target = 'p' + ((direction + n) % n)
        assert.equal(result.state.current, 'p' + ((steps * direction + n) % n))
        assert.equal(result.state.direction, value === 'reverse' ? -direction : direction)
        assert.equal(result.secrets[target].hand.length, value === 'draw2' ? 3 : 1)
        assert.equal(result.state.turnExpiresAt, 1000 + TURN_MS)
        assert.equal(result.state.turn, 2)
        assert.notEqual(e.state.stepId, result.state.stepId)
        assert.throws(() => move(result, 'p0', { type: 'play', cardId: result.state.top.id }, 1001))
        assert.ok(parseEngine(result))
      }
    }
  }
  assert.equal(cardLabel(fixed([[red('again')], [blue(5)]]).secrets.p0.hand[0]), 'Bis · Vermelho')
})

test('coringa exige uma das quatro cores e a próxima carta respeita a escolha', () => {
  const e = fixed([[wild, red(1)], [blue(9), red(2)]])
  assert.equal(cardLabel(e.secrets.p0.hand[0]), 'Coringa')
  for (const color of colors) assert.equal(play(e, 0, color).state.color, color)
  for (const bad of [undefined, 'wild', 'orange', null, {}]) assert.throws(() => play(e, 0, bad))
  assert.throws(() => play(e, 1, 'green'))
  const after = play(e, 0, 'blue')
  assert.equal(after.state.top.color, 'wild')
  assert.ok(canPlay(after.state, after.secrets.p1.hand[0]))
  assert.throws(() => play(after, 1), /Combine/)
  assert.equal(play(after).state.color, 'blue')
})

test('compra voluntária e tempo esgotado avançam uma única vez sem revelar a carta', () => {
  const e = fixed([[red(2)], [red(3)], [red(1)]])
  const picked = e.deck.at(-1)
  const manual = move(e, 'p0', { type: 'draw' }, 50)
  assert.deepEqual(manual.secrets.p0.hand.at(-1), picked)
  assert.equal(manual.state.current, 'p1')
  assert.equal(manual.state.deckCount, e.state.deckCount - 1)
  assert.ok(!JSON.stringify(manual.state).includes(JSON.stringify(picked.id)))
  assert.equal(expire(e, TURN_MS - 1), e)
  assert.throws(() => move(e, 'p0', { type: 'draw' }, TURN_MS), /tempo/)
  const timed = expire(e, TURN_MS + 500)
  assert.deepEqual(timed.secrets, manual.secrets)
  assert.equal(timed.state.current, 'p1')
  assert.match(timed.state.lastEvent, /Tempo esgotado/)
  assert.equal(expire(timed, TURN_MS + 500), timed)
  assert.equal(timed.state.turnExpiresAt, 2 * TURN_MS + 500)
})

test('reciclagem no meio do +2 preserva topo e todas as cartas sem duplicação', () => {
  const e = fixed([[red('draw2'), blue(6)], [blue(7)], [blue(8)]])
  e.discard = e.deck.splice(1)
  e.state.deckCount = 1
  const last = e.deck[0]
  const result = play(e)
  assert.equal(result.discard.length, 0)
  assert.deepEqual(result.secrets.p1.hand[1], last)
  assert.equal(result.secrets.p1.hand.length, 3)
  assert.deepEqual(result.state.top, e.secrets.p0.hand[0])
  assert.equal(result.state.current, 'p2')
  assert.equal(new Set(pack(result).map(c => c.id)).size, DECK_SIZE)
  assert.ok(parseEngine(result))
})

test('+2 com todas as cartas nas mãos compra só o descarte disponível e pula a vez', () => {
  const e = fixed([[red('draw2'), blue(2)], [blue(1)], [blue(3)]])
  e.secrets.p2.hand.push(...e.deck.splice(0))
  e.state.players[2].count = e.secrets.p2.hand.length
  e.state.deckCount = 0
  const next = play(e)
  assert.equal(next.state.current, 'p2')
  assert.equal(next.state.players[1].count, 2)
  assert.deepEqual(next.secrets.p1.hand.at(-1), e.state.top)
  assert.equal(next.state.deckCount, 0)
  assert.ok(parseEngine(next))
})

test('saídas recolhem mãos, pulam ausentes e só reiniciam o relógio se a vez mudar', () => {
  const e = fixed([[red(2)], [red(3)], [blue(8)], [blue(7)]], { direction: -1 })
  const all = new Set(['p0', 'p1', 'p2', 'p3', 'observer'])
  assert.equal(sync(e, all, 10), e)
  const first = sync(e, new Set(['p0', 'p1', 'p2']), 300)
  assert.equal(first.state.turnExpiresAt, TURN_MS)
  assert.equal(first.state.current, 'p0')
  assert.deepEqual(first.secrets.p3, emptyPrivate)
  assert.equal(first.state.players[3].count, 0)
  assert.equal(sync(first, all, 500), first)
  const second = sync(first, new Set(['p1', 'p2']), 700)
  assert.equal(second.state.current, 'p2')
  assert.equal(second.state.turnExpiresAt, TURN_MS + 700)
  assert.notEqual(second.state.stepId, first.state.stepId)
  assert.ok(parseEngine(second))
  const last = sync(second, new Set(['p1']), 800)
  assert.equal(last.state.reason, 'last')
  assert.equal(last.state.winner, 'p1')
  assert.equal(last.state.turnExpiresAt, 0)
  assert.equal(sync(last, new Set()), last)
  const nobody = sync(e, new Set(), 700)
  assert.equal(nobody.state.reason, 'draw')
  assert.equal(nobody.state.winner, '')
  assert.ok(parseEngine(nobody))
  assert.ok(parseEngine(last))
})

test('vitória por mão vazia precede o limite, desempate pelo menor número de cartas ou empate', () => {
  const won = play(fixed([[red('again')], [blue(2)]], { turn: MAX_TURNS }))
  assert.equal(won.state.winner, 'p0')
  assert.equal(won.state.reason, 'empty')
  assert.equal(won.state.phase, 'finished')
  assert.equal(won.state.current, '')
  assert.equal(won.state.turnExpiresAt, 0)
  assert.equal(expire(won, 9999999), won)
  assert.throws(() => move(won, 'p0', { type: 'draw' }, 5), /terminou/)
  const deal = hands => move(fixed(hands, { turn: MAX_TURNS }), 'p0', { type: 'draw' }, 100)
  const limit = deal([[red(3)], [blue(7)]])
  assert.equal(limit.state.reason, 'limit')
  assert.equal(limit.state.winner, 'p1')
  const tied = deal([[red(3)], [blue(7), blue(8)]])
  assert.equal(tied.state.reason, 'draw')
  assert.equal(tied.state.winner, '')
  for (const result of [won, limit, tied]) assert.deepEqual(parseEngine(result), result)
  assert.equal(parseState({ ...won.state, winner: 'p1' }), null)
  assert.equal(parseState({ ...tied.state, reason: 'limit', winner: 'p0' }), null)
  const rematch = create('host', members(2))
  assert.notEqual(rematch.state.gameId, won.state.gameId)
  assert.notEqual(rematch.state.stepId, won.state.stepId)
})

test('estado público e dados dirigidos só preservam campos permitidos, cartas válidas e atores únicos', () => {
  const e = create('host', members(15))
  const s = e.state
  const raw = json(s)
  raw.secrets = e.secrets
  raw.deck = e.deck
  raw.players[0].hand = e.secrets.p0.hand
  raw.top.private = 'não transmitir'
  assert.deepEqual(parseState(raw), s)
  const p = s.players[0]
  const card = e.secrets.p0.hand[0]
  for (const patch of [
    { players: [p] }, { players: [...s.players, p] }, { players: [p, p] },
    { players: [null, p] }, { players: [p, { ...p, identity: 'z', count: -1 }] },
    { players: [p, { ...p, identity: 'z', away: true }] },
    { current: 'outsider' }, { controllerIdentity: '' }, { color: 'wild' }, { gameId: 'inválido' },
    { top: null }, { top: { ...s.top, value: 'wild' } }, { phase: 'unknown' }, { stepId: '' },
    { turn: MAX_TURNS + 1 }, { direction: 0 }, { revision: -1 }, { turnExpiresAt: 0 },
    { winner: p.identity }, { reason: 'draw' }, { deckCount: DECK_SIZE - 1 },
  ]) assert.equal(parseState({ ...s, ...patch }), null)
  assert.deepEqual(parsePrivate({ hand: [{ ...card, extra: 1 }], deck: e.deck }), { hand: [card] })
  const fake = { ...card, value: 'not-a-card' }
  for (const bad of [null, {}, [], { hand: [null] }, { hand: [card, card] }, { hand: [fake] }, { hand: pack(e) }])
    assert.equal(parsePrivate(bad), null)
  for (const bad of [null, {}, { type: 'reset' }, { type: 'draw', cardId: card.id }, { type: 'play', cardId: 'unknown' }])
    assert.equal(parseMove(bad), null)
  assert.deepEqual(parseMove({ type: 'draw', extra: 1 }), { type: 'draw' })
})

test('a recuperação rejeita montes adulterados, mãos ausentes, cartas duplicadas e segredos extras', () => {
  const e = create('host', members(15))
  for (const corrupt of [
    x => x.secrets.p0.hand.pop(),
    x => { x.secrets.p1.hand[0] = x.secrets.p0.hand[0] },
    x => { x.secrets.p0.hand[2] = x.state.top },
    x => { x.secrets.p1.hand[0].id = 'bad' },
    x => { delete x.secrets.p0 },
    x => { x.secrets.newcomer = { hand: [] } },
    x => x.deck.pop(),
    x => { x.deck[0] = x.deck[1] },
    x => x.discard.push(x.deck[0]),
    x => { x.state.deckCount += 1 },
  ]) {
    const bad = json(e)
    corrupt(bad)
    assert.equal(parseEngine(bad), null)
    assert.throws(() => move(bad, e.state.current, { type: 'draw' }), /recuperar/)
  }
})

test('as mensagens de 15 jogadores e a maior mão física cabem em 14 KiB', () => {
  const e = create(crypto.randomUUID(), members(15).map(p => ({ ...p, name: '顔'.repeat(80), identity: crypto.randomUUID() })))
  const envelope = { epoch: 999999, clockAt: Date.now(), revision: 999999, gameId: e.state.gameId }
  const data = { hand: pack(e).slice(1) }
  assert.deepEqual(parsePrivate(data), data)
  const largest = bytes({ type: 'private', ...envelope, data })
  const publicSize = bytes({ type: 'state', ...envelope, state: e.state })
  assert.ok(largest < 14 * 1024 && publicSize < 14 * 1024)
  assert.ok(bytes({ authority: e, secrets: e.secrets }) < 524288)
  console.log(`15 pessoas, pacote público de ${publicSize} bytes, 179 cartas privadas em ${largest} bytes`)
})

test('180 turnos sem intervenção terminam mesmo quando o monte está vazio', () => {
  let e = create('host', members(15), 0)
  const top = e.state.top
  for (let turn = 1; turn <= MAX_TURNS; turn++) {
    assert.equal(e.state.turn, turn)
    e = expire(e, e.state.turnExpiresAt)
    assert.deepEqual(e.state.top, top)
  }
  assert.equal(e.state.phase, 'finished')
  assert.equal(e.state.deckCount, 0)
  assert.ok(parseEngine(e))
})

test('partidas completas entre 2 e 15 pessoas preservam todas as cartas a cada decisão e após retomar', () => {
  for (let n = 2; n <= 15; n++) {
    let e = create('host', members(n), 0)
    for (let i = 1; i <= MAX_TURNS && e.state.phase === 'playing'; i++) {
      const actor = e.state.current
      const card = e.secrets[actor].hand.find(c => canPlay(e.state, c))
      const action = card ? { type: 'play', cardId: card.id, color: card.value === 'wild' ? colors[i % 4] : undefined }
        : { type: 'draw' }
      const previous = e
      const next = move(e, actor, action, i * 100)
      assert.notEqual(next.state.stepId, previous.state.stepId)
      assert.ok(next.state.revision > previous.state.revision)
      assert.equal(pack(next).length, DECK_SIZE)
      e = parseEngine(json(next))
      assert.ok(e)
    }
    assert.equal(e.state.phase, 'finished')
  }
})
