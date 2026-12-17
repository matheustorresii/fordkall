export const colors = ['red', 'blue', 'green', 'yellow'] as const
const values = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 'reverse', 'skip', 'draw2', 'again'] as const
export type Color = (typeof colors)[number]
export type Value = (typeof values)[number] | 'wild'
export type Card = { id: string; color: Color | 'wild'; value: Value }
export type Secret = { hand: Card[] }
export type Move = { type: 'draw' } | { type: 'play'; cardId: string; color?: Color }
type Member = { identity: string; name: string }
export type State = {
  gameId: string
  controllerIdentity: string
  revision: number
  phase: 'lobby' | 'playing' | 'finished'
  stepId: string
  turnExpiresAt: number
  players: (Member & { count: number; away: boolean })[]
  current: string
  top: Card | null
  color: Color | null
  direction: 1 | -1
  turn: number
  deckCount: number
  winner: string
  reason: '' | 'empty' | 'last' | 'limit' | 'draw'
  lastEvent: string
}
export type Engine = {
  state: State
  secrets: Record<string, Secret>
  deck: Card[]
  discard: Card[]
}

export const TURN_MS = 20_000
export const MAX_TURNS = 180
export const emptyPrivate: Secret = { hand: [] }
export const colorNames: Record<Color, string> = {
  red: 'Vermelho', blue: 'Azul', green: 'Verde', yellow: 'Amarelo',
}
const labels = { reverse: 'Inverter', skip: 'Pular', draw2: '+2', again: 'Bis', wild: 'Coringa' }
export const cardLabel = (card: Card) => card.color === 'wild' ? labels.wild :
  `${typeof card.value === 'number' ? card.value : labels[card.value]} · ${colorNames[card.color]}`
export const canPlay = (state: State, card: Card) =>
  state.phase === 'playing' && !!state.top &&
  (card.value === 'wild' || card.color === state.color || card.value === state.top.value)

export const emptyState = (controllerIdentity: string, revision = 0): State => ({
  gameId: '', controllerIdentity, revision, phase: 'lobby', stepId: '', turnExpiresAt: 0,
  players: [], current: '', top: null, color: null, direction: 1, turn: 0, deckCount: 0,
  winner: '', reason: '', lastEvent: '',
})

// Three complete sets of 56 cards and 12 wilds. Compact physical IDs keep even
// a nearly full deck under the size limit of a directed LiveKit data packet.
const catalog = new Map<string, Card>()
function register(color: Card['color'], value: Value) {
  const id = 'v' + catalog.size.toString(36)
  catalog.set(id, { id, color, value })
}
for (let set = 0; set < 3; set++) {
  for (const color of colors) for (const value of values) register(color, value)
  for (let i = 0; i < 4; i++) register('wild', 'wild')
}
export const DECK_SIZE = catalog.size

const text = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v)
const identity = (v: unknown): v is string =>
  text(v, 128) && v.length > 0 && v.trim() === v && !Object.hasOwn(Object.prototype, v)
const uuid = (v: unknown): v is string => typeof v === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v)
const integer = (v: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(v) && v >= 0 && v <= max
const validColor = (v: unknown): v is Color => colors.includes(v as Color)

function parseCard(v: unknown): Card | null {
  if (!v || typeof v !== 'object') return null
  const raw = v as Card
  const known = catalog.get(raw.id)
  return known && known.value === raw.value && known.color === raw.color ? { ...known } : null
}

function parsePile(v: unknown): Card[] | null {
  if (!Array.isArray(v) || v.length >= DECK_SIZE) return null
  const seen = new Set<string>()
  const cards: Card[] = []
  for (const data of v) {
    const card = parseCard(data)
    if (!card || seen.has(card.id)) return null
    cards.push(card)
    seen.add(card.id)
  }
  return cards
}

export function parsePrivate(v: unknown): Secret | null {
  if (!v || typeof v !== 'object') return null
  const hand = parsePile((v as Secret).hand)
  return hand ? { hand } : null
}

export function parseMove(v: unknown): Move | null {
  if (!v || typeof v !== 'object') return null
  const raw = v as Record<string, unknown>
  if (raw.type === 'draw' && raw.cardId === undefined && raw.color === undefined) return { type: 'draw' }
  if (raw.type !== 'play' || typeof raw.cardId !== 'string') return null
  const card = catalog.get(raw.cardId)
  if (!card) return null
  if (card.value === 'wild') return validColor(raw.color)
    ? { type: 'play', cardId: card.id, color: raw.color }
    : null
  return raw.color === undefined ? { type: 'play', cardId: card.id } : null
}

function fewest(players: State['players']) {
  const minimum = Math.min(...players.map(p => p.count))
  const best = players.filter(p => p.count === minimum)
  return best.length === 1 ? best[0]!.identity : ''
}

function validResult(s: State, active: State['players']) {
  if (s.current || s.turnExpiresAt !== 0) return false
  const empty = active.filter(p => p.count === 0)
  if (s.reason === 'empty') return active.length >= 2 && empty.length === 1 && empty[0]!.identity === s.winner
  if (empty.length) return false
  if (s.reason === 'last') return active.length === 1 && active[0]!.identity === s.winner
  if (!active.length) return s.reason === 'draw' && s.winner === ''
  if (s.turn !== MAX_TURNS || active.length < 2) return false
  const winner = fewest(active)
  return s.winner === winner && s.reason === (winner ? 'limit' : 'draw')
}

// Rebuild each public field. Never spread wire data into state or include hands.
export function parseState(v: unknown): State | null {
  if (!v || typeof v !== 'object') return null
  const s = v as State
  if (!identity(s.controllerIdentity) || !integer(s.revision) || !Array.isArray(s.players) ||
    !text(s.lastEvent, 240) || !integer(s.turn, MAX_TURNS) || !integer(s.turnExpiresAt) ||
    !integer(s.deckCount, DECK_SIZE - 1) || (s.direction !== 1 && s.direction !== -1)) return null
  if (s.phase === 'lobby') {
    if (s.gameId !== '' || s.stepId !== '' || s.players.length || s.turn || s.turnExpiresAt ||
      s.current !== '' || s.top !== null || s.color !== null || s.direction !== 1 || s.deckCount ||
      s.winner !== '' || s.reason !== '' || s.lastEvent !== '') return null
    return emptyState(s.controllerIdentity, s.revision)
  }
  const top = parseCard(s.top)
  if (!uuid(s.gameId) || !uuid(s.stepId) || !s.turn || s.players.length < 2 || s.players.length > 15 ||
    !top || !validColor(s.color) || (top.color !== 'wild' && s.color !== top.color) ||
    !text(s.current, 128) || !text(s.winner, 128)) return null

  const players: State['players'] = []
  const ids = new Set<string>()
  let accounted = 1 + s.deckCount
  for (const p of s.players) {
    if (!p || !identity(p.identity) || ids.has(p.identity) || !text(p.name, 80) || !p.name.trim() ||
      typeof p.away !== 'boolean' || !integer(p.count, DECK_SIZE - 1) || (p.away && p.count !== 0)) return null
    ids.add(p.identity)
    players.push({ identity: p.identity, name: p.name, count: p.count, away: p.away })
    accounted += p.count
  }
  if (accounted > DECK_SIZE) return null
  const active = players.filter(p => !p.away)
  if (s.phase === 'playing') {
    if (active.length < 2 || active.some(p => !p.count) || !active.some(p => p.identity === s.current) ||
      !s.turnExpiresAt || s.reason !== '' || s.winner !== '') return null
  } else if (s.phase !== 'finished' || !validResult(s, active)) return null

  return {
    gameId: s.gameId, controllerIdentity: s.controllerIdentity, revision: s.revision,
    phase: s.phase, stepId: s.stepId, turnExpiresAt: s.turnExpiresAt, players,
    current: s.current, top, color: s.color, direction: s.direction, turn: s.turn,
    deckCount: s.deckCount, winner: s.winner, reason: s.reason, lastEvent: s.lastEvent,
  }
}

export function parseEngine(v: unknown): Engine | null {
  if (!v || typeof v !== 'object') return null
  const raw = v as Engine
  const state = parseState(raw.state)
  if (!state?.top || !raw.secrets || typeof raw.secrets !== 'object' || Array.isArray(raw.secrets) ||
    Object.keys(raw.secrets).length !== state.players.length) return null
  const deck = parsePile(raw.deck)
  const discard = parsePile(raw.discard)
  if (!deck || !discard || deck.length !== state.deckCount) return null
  const all = [state.top, ...deck, ...discard]
  const secrets: Record<string, Secret> = {}
  for (const p of state.players) {
    if (!Object.hasOwn(raw.secrets, p.identity)) return null
    const secret = parsePrivate(raw.secrets[p.identity])
    if (!secret || secret.hand.length !== p.count) return null
    secrets[p.identity] = secret
    all.push(...secret.hand)
  }
  if (all.length !== DECK_SIZE || new Set(all.map(card => card.id)).size !== DECK_SIZE) return null
  return { state, secrets, deck, discard }
}

function randomIndex(size: number) {
  const limit = 2 ** 32 - (2 ** 32 % size)
  const n = new Uint32Array(1)
  do { crypto.getRandomValues(n) } while (n[0]! >= limit)
  return n[0]! % size
}
function shuffle(cards: Card[]) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[cards[i], cards[j]] = [cards[j]!, cards[i]!]
  }
  return cards
}

export function create(controllerIdentity: string, members: Member[], now = Date.now()): Engine {
  if (!Array.isArray(members) || members.length < 2 || members.length > 15)
    throw Error('Vira-Cor precisa de 2 a 15 pessoas.')
  if (!identity(controllerIdentity) || members.some(p => !p || !identity(p.identity) || typeof p.name !== 'string') ||
    new Set(members.map(p => p.identity)).size !== members.length)
    throw Error('Confira a lista de participantes da mesa.')
  const deck = shuffle([...catalog.values()].map(card => ({ ...card })))
  const top = deck.splice(deck.findIndex(card => typeof card.value === 'number'), 1)[0]!
  const secrets: Record<string, Secret> = {}
  const players = members.map(({ identity, name }, i) => {
    const hand = deck.splice(-7)
    secrets[identity] = { hand }
    return {
      identity, name: name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80) || `Pessoa ${i + 1}`,
      count: hand.length, away: false,
    }
  })
  const current = players[randomIndex(players.length)]!
  return {
    state: {
      ...emptyState(controllerIdentity), gameId: crypto.randomUUID(), stepId: crypto.randomUUID(),
      phase: 'playing', players, top, color: top.color as Color, current: current.identity,
      turn: 1, turnExpiresAt: now + TURN_MS, deckCount: deck.length, lastEvent: `${current.name} começa.`,
    },
    secrets, deck, discard: [],
  }
}

function copy(engine: Engine) {
  const next = parseEngine(engine)
  if (!next) throw Error('Não foi possível recuperar todas as cartas da partida.')
  next.state.stepId = crypto.randomUUID()
  next.state.revision++
  return next
}

type Player = State['players'][number]
function draw(engine: Engine, player: Player, amount: number) {
  let received = 0
  while (received < amount) {
    if (!engine.deck.length) engine.deck = shuffle(engine.discard.splice(0))
    const card = engine.deck.pop()
    if (!card) break
    engine.secrets[player.identity]!.hand.push(card)
    received++
  }
  player.count += received
  engine.state.deckCount = engine.deck.length
  return received
}

function finish(s: State, winner: string, reason: State['reason']) {
  s.phase = 'finished'
  s.turnExpiresAt = 0
  s.current = ''
  s.winner = winner
  s.reason = reason
}

function playTurn(engine: Engine, action: Move, now: number, timeout = false): Engine {
  const next = copy(engine)
  const s = next.state
  const active = s.players.filter(p => !p.away)
  const index = active.findIndex(p => p.identity === s.current)
  const player = active[index]!
  const after = (steps: number) => active[(index + steps * s.direction + active.length) % active.length]!
  let steps = 1
  if (action.type === 'draw') {
    const count = draw(next, player, 1)
    const prefix = timeout ? 'Tempo esgotado. ' : ''
    s.lastEvent = prefix + (count ? `${player.name} comprou uma carta e passou.` : `Sem cartas no monte. ${player.name} passou.`)
  } else {
    const hand = next.secrets[player.identity]!.hand
    const pos = hand.findIndex(card => card.id === action.cardId)
    if (pos < 0) throw Error('Essa carta não está na sua mão.')
    const card = hand[pos]!
    if (!canPlay(s, card)) throw Error('Combine a cor, o número ou o símbolo da mesa.')
    hand.splice(pos, 1)
    player.count--
    next.discard.push(s.top!)
    s.top = card
    s.color = card.color === 'wild' ? action.color! : card.color
    s.lastEvent = `${player.name} jogou ${cardLabel(card)}.`
    if (card.value === 'reverse') {
      s.direction = s.direction === 1 ? -1 : 1
      if (active.length === 2) steps = 0
    } else if (card.value === 'skip') steps = 2
    else if (card.value === 'again') steps = 0
    else if (card.value === 'draw2') {
      const target = after(1)
      const count = draw(next, target, 2)
      s.lastEvent = `${player.name} jogou +2. ${target.name} comprou ${count} ${count === 1 ? 'carta' : 'cartas'} e perdeu a vez.`
      steps = 2
    } else if (card.value === 'wild') s.lastEvent = `${player.name} escolheu ${colorNames[s.color]}.`
  }
  if (!player.count) finish(s, player.identity, 'empty')
  else if (s.turn === MAX_TURNS) {
    const winner = fewest(active)
    finish(s, winner, winner ? 'limit' : 'draw')
  } else {
    s.turn++
    s.current = after(steps).identity
    s.turnExpiresAt = now + TURN_MS
  }
  return next
}

export function move(engine: Engine, who: string, action: Move, now = Date.now()): Engine {
  const s = engine.state
  if (s.phase !== 'playing') throw Error('Esta partida já terminou.')
  if (s.current !== who) throw Error('Aguarde sua vez.')
  if (now >= s.turnExpiresAt) throw Error('O tempo desta jogada acabou.')
  const parsed = parseMove(action)
  if (!parsed) throw Error('Confira a carta e escolha uma cor válida para o coringa.')
  return playTurn(engine, parsed, now)
}

export function expire(engine: Engine, now = Date.now()): Engine {
  if (engine.state.phase !== 'playing' || now < engine.state.turnExpiresAt) return engine
  return playTurn(engine, { type: 'draw' }, now, true)
}

export function sync(engine: Engine, connected: Set<string>, now = Date.now()): Engine {
  const before = engine.state
  if (before.phase !== 'playing' || before.players.every(p => p.away || connected.has(p.identity))) return engine
  const next = copy(engine)
  const s = next.state
  for (const player of s.players) {
    if (player.away || connected.has(player.identity)) continue
    player.away = true
    player.count = 0
    next.discard.push(...next.secrets[player.identity]!.hand.splice(0))
  }
  const active = s.players.filter(p => !p.away)
  if (active.length < 2) {
    const last = active[0]
    finish(s, last?.identity ?? '', last ? 'last' : 'draw')
    s.lastEvent = last ? `${last.name} ficou por último e venceu.` : 'Todos saíram da partida.'
  } else {
    if (!connected.has(s.current)) {
      let index = s.players.findIndex(p => p.identity === s.current)
      do { index = (index + s.direction + s.players.length) % s.players.length } while (s.players[index]!.away)
      s.current = s.players[index]!.identity
      s.turnExpiresAt = now + TURN_MS
    }
    s.lastEvent = 'As cartas de quem saiu voltam ao monte na próxima mistura.'
  }
  return next
}
