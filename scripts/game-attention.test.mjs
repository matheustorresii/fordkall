import test from 'node:test'
import assert from 'node:assert/strict'
import { gameAttention, takeGameCue } from '../src/games/gameAttention.ts'
import {
  applyTrucoMove,
  createTrucoMatch,
  syncTrucoMembers,
} from '../src/games/truco.ts'
import { applyOdinMove, createOdinMatch } from '../src/games/odin.ts'
import { applyPokerAction, createPokerMatch } from '../src/games/poker.ts'
import { applyCoupMove, createCoupMatch } from '../src/games/coup.ts'
import {
  applyCodenamesMove,
  createCodenamesMatch,
  emptyCodenamesState,
} from '../src/games/codenames.ts'
import {
  createGartic,
  createImpostor,
  defaultGarticSettings,
  defaultImpostorSettings,
  moveGartic,
  moveImpostor,
} from '../src/games/partyGames.ts'

const players = ['Ana', 'Bia', 'Caio', 'Dani'].map((name, i) => ({
  name,
  identity: `p${i}`,
}))
const notice = (kind, state, identity = 'p0', keyReady = true) =>
  gameAttention(kind, { [kind]: state }, identity, keyReady)

test('ODIN hands off a real turn and spectators never get a turn prompt', () => {
  const e = createOdinMatch(players, undefined, { random: () => 0 })
  const actor = e.state.current
  assert.equal(notice('odin', e.state, actor).title, 'É sua vez!')
  assert.equal(notice('odin', e.state, 'spectator').cue, undefined)
  const next = applyOdinMove(e, actor, {
    type: 'play',
    cardIds: [e.hands[actor][0].id],
  })
  assert.equal(notice('odin', next.state, actor).tone, 'quiet')
  assert.equal(notice('odin', next.state, next.state.current).cue, 'turn')
})

test('Truco prompts only the responding duo during raises, then restores the true turn', () => {
  const e = createTrucoMatch(players)
  assert.equal(notice('truco', e.state, 'p1').cue, 'turn')
  const raised = applyTrucoMove(e, 'p1', { type: 'call-truco' })
  assert.equal(notice('truco', raised.state, 'p1').cue, undefined)
  assert.equal(notice('truco', raised.state, 'p0').cue, 'raise')
  assert.equal(notice('truco', raised.state, 'p2').cue, 'raise')
  const paused = syncTrucoMembers(raised, new Set(['p0', 'p1', 'p2']))
  assert.equal(notice('truco', paused.state, 'p0').title, 'Partida pausada')
  const accepted = applyTrucoMove(raised, 'p2', { type: 'accept-raise' })
  assert.equal(notice('truco', accepted.state, 'p1').cue, 'turn')
})

test('Poker prompts the legal actor and no one during automatic runout', () => {
  const e = createPokerMatch(players.slice(0, 2))
  const first = e.state.current
  assert.equal(notice('poker', e.state, first).cue, 'turn')
  const jam = applyPokerAction(e, first, { type: 'all-in' })
  assert.equal(notice('poker', jam.state, first).cue, undefined)
  const second = jam.state.current
  assert.equal(notice('poker', jam.state, second).cue, 'turn')
  const runout = applyPokerAction(jam, second, { type: 'call' })
  assert.equal(notice('poker', runout.state, first).title, 'Apostas encerradas')
  assert.equal(notice('poker', runout.state, second).cue, undefined)
})

test('Kiwi distinguishes a turn from a forced gift or defense and does not chime after its own reaction window', () => {
  const base = {
    gameId: 'kiwi',
    phase: 'playing',
    players: players.map((p) => ({ ...p, alive: true })),
    currentPlayerIdentity: 'p0',
    turnsRemaining: 1,
    discard: [],
  }
  const heard = new Map()
  const original = notice('kiwi', base)
  assert.equal(takeGameCue(heard, 'kiwi', original.scope, original.cue), true)
  const reaction = notice('kiwi', { ...base, pendingAction: {} })
  assert.equal(reaction.cue, undefined)
  assert.equal(takeGameCue(heard, 'kiwi', reaction.scope, reaction.cue), false)
  const sameTurn = notice('kiwi', { ...base, revision: 42 })
  assert.equal(takeGameCue(heard, 'kiwi', sameTurn.scope, sameTurn.cue), false)
  const gift = {
    ...base,
    prompt: {
      kind: 'favor',
      actorIdentity: 'p0',
      targetIdentity: 'p1',
      label: 'Entregue uma carta',
    },
  }
  assert.equal(notice('kiwi', gift).cue, undefined)
  assert.equal(
    notice('kiwi', gift, 'p1').title,
    'Escolha uma carta para entregar',
  )
  assert.equal(
    notice('kiwi', { ...base, pendingDefenseIdentity: 'p2' }, 'p2').title,
    'Defenda-se!',
  )
  const otherTurn = notice('kiwi', { ...base, currentPlayerIdentity: 'p1' })
  takeGameCue(heard, 'kiwi', otherTurn.scope, otherTurn.cue)
  assert.equal(takeGameCue(heard, 'kiwi', original.scope, original.cue), true)
})

test('Coup gives optional challengers a visual prompt and sounds when the challenged player must act', () => {
  const e = createCoupMatch(players, undefined, { starter: 'p0' })
  const claim = applyCoupMove(e, 'p0', { type: 'act', action: 'tax' })
  assert.equal(notice('coup', claim.state, 'p1').title, 'Você pode contestar')
  assert.equal(notice('coup', claim.state, 'p1').cue, undefined)
  const challenge = applyCoupMove(claim, 'p1', { type: 'challenge' })
  assert.equal(notice('coup', challenge.state).cue, 'proof')
  assert.equal(notice('coup', challenge.state, 'p1').cue, undefined)
})

test('Codenames waits for the master’s key and only alerts the agents of the active team', () => {
  const e = createCodenamesMatch({
    ...emptyCodenamesState('p0'),
    players: players.map((p, i) => ({
      ...p,
      team: i < 2 ? 'red' : 'blue',
      role: i % 2 ? 'operative' : 'spymaster',
      connected: true,
    })),
  })
  const master = e.state.players.find(
    (p) => p.team === e.state.turnTeam && p.role === 'spymaster',
  ).identity
  const agent = e.state.players.find(
    (p) => p.team === e.state.turnTeam && p.role === 'operative',
  ).identity
  assert.equal(notice('codenames', e.state, master, false).cue, undefined)
  assert.equal(notice('codenames', e.state, master).cue, 'turn')
  assert.equal(notice('codenames', e.state, agent).cue, undefined)
  const clue = applyCodenamesMove(e, master, {
    type: 'clue',
    word: 'xilofônico',
    count: 2,
  })
  assert.equal(notice('codenames', clue.state, master).cue, undefined)
  const guess = notice('codenames', clue.state, agent)
  assert.equal(guess.cue, 'guess')
  assert.equal(
    notice('codenames', { ...clue.state, stepId: 'a word was revealed' }, agent)
      .scope,
    guess.scope,
  )
})

test('Gartic uses one cue to hand over the pencil and one to invite each eligible guesser', () => {
  const e = createGartic('p0', players, defaultGarticSettings, 1000)
  const choose = notice('gartic', e.state)
  assert.match(choose.detail, /palavra/)
  const drawing = moveGartic(
    e,
    'p0',
    { type: 'choose', word: e.choices[0] },
    2000,
  )
  const artist = notice('gartic', drawing.state)
  assert.equal(artist.scope, choose.scope)
  assert.match(artist.detail, /desenhar/)
  assert.equal(notice('gartic', drawing.state, 'p1').cue, 'guess')
  assert.equal(
    notice('gartic', { ...drawing.state, guessed: ['p1'] }, 'p1').cue,
    undefined,
  )
  assert.equal(
    notice(
      'gartic',
      {
        ...drawing.state,
        settings: { ...drawing.state.settings, mode: 'telephone' },
      },
      'p1',
    ).cue,
    undefined,
  )
})

test('ITO, The Mind and Impostor announce what each participant can do in simultaneous phases', () => {
  const card = { id: '1', ownerIdentity: 'p0', clue: '' }
  const ito = {
    gameId: 'ito',
    players,
    cards: [card],
    order: [null],
    phase: 'clue',
    revealVotes: [],
  }
  assert.equal(notice('ito', ito).title, 'Dê sua dica')
  assert.equal(
    notice('ito', { ...ito, cards: [{ ...card, clue: 'Uma dica' }] }).title,
    'Posicione sua carta',
  )
  assert.equal(notice('ito', { ...ito, phase: 'order' }).cue, 'vote')
  assert.equal(
    notice('ito', { ...ito, phase: 'order', revealVotes: ['p0'] }).cue,
    undefined,
  )
  const mind = {
    gameId: 'mind',
    phase: 'playing',
    level: 1,
    players: players.map((p, i) => ({ ...p, cardsRemaining: i ? 1 : 0 })),
  }
  assert.equal(notice('mind', mind).cue, undefined)
  assert.equal(notice('mind', mind, 'p1').title, 'Você já pode jogar')
  let impostor = createImpostor('p0', players, defaultImpostorSettings)
  assert.equal(notice('impostor', impostor.state).cue, undefined)
  for (const p of players.slice(0, 3))
    impostor = moveImpostor(impostor, p.identity, { type: 'request-vote' })
  assert.equal(notice('impostor', impostor.state).cue, 'vote')
  impostor = moveImpostor(impostor, 'p0', { type: 'vote', target: 'p1' })
  assert.equal(notice('impostor', impostor.state).title, 'Voto enviado')
})
