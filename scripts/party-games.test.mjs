import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createImpostor,
  closeImpostorVoting,
  cleanWord,
  moveImpostor,
  syncImpostor,
  defaultImpostorSettings,
  parseImpostorState,
  majority,
  createGartic,
  moveGartic,
  syncGartic,
  defaultGarticSettings,
  parseGarticState,
  readGarticSettings,
  readImpostorSettings,
} from '../src/games/partyGames.ts'
import { WORD_PAIRS } from '../src/games/impostorWords.ts'
const players = Array.from({ length: 5 }, (_, i) => ({
  identity: `p${i}`,
  name: `Jogador ${i}`,
}))
test('impostor: exactly one alternate word and no public secret before result', () => {
  const e = createImpostor('p0', players, defaultImpostorSettings)
  assert.equal(
    Object.values(e.secrets).filter((s) => s.word === e.otherWord).length,
    1,
  )
  assert.equal(
    Object.values(e.secrets).filter((s) => s.word === e.word).length,
    4,
  )
  assert.ok(!JSON.stringify(e.state).includes(e.word))
  assert.equal(e.state.result, null)
  assert.ok(parseImpostorState(e.state))
})
test('explicit impostor mode hides the word from the impostor', () => {
  const e = createImpostor('p0', players, {
    ...defaultImpostorSettings,
    mode: 'impostor',
  })
  assert.equal(e.secrets[e.impostor].word, 'IMPOSTOR')
})
test('absolute majority, toggle and duplicate requests do not inflate votes', () => {
  let e = createImpostor('p0', players, defaultImpostorSettings)
  assert.equal(majority(5), 3)
  for (const who of ['p0', 'p1'])
    e = moveImpostor(e, who, { type: 'request-vote' })
  assert.equal(e.state.phase, 'talk')
  e = moveImpostor(e, 'p1', { type: 'request-vote' })
  assert.equal(e.state.requests.length, 1)
  e = moveImpostor(e, 'p1', { type: 'request-vote' })
  e = moveImpostor(e, 'p2', { type: 'request-vote' })
  assert.equal(e.state.phase, 'vote')
})
test('ballots stay private until all players vote, then reveal the full tally', () => {
  let e = createImpostor('p0', players, defaultImpostorSettings)
  for (let i = 0; i < 3; i++)
    e = moveImpostor(e, `p${i}`, { type: 'request-vote' })
  for (let i = 0; i < 4; i++)
    e = moveImpostor(e, `p${i}`, { type: 'vote', target: e.impostor })
  assert.equal(e.state.result, null)
  assert.equal('ballots' in e.state, false)
  e = moveImpostor(e, 'p4', { type: 'vote', target: e.impostor })
  assert.equal(e.state.result.caught, true)
  assert.equal(e.state.result.counts[e.impostor], 5)
  assert.ok(parseImpostorState(e.state))
})
test('a vote can finish with absent voters and the next round uses the newly chosen settings', () => {
  let e = createImpostor('p0', players, defaultImpostorSettings)
  assert.throws(() => closeImpostorVoting(e), /terminou/)
  for (const who of ['p0', 'p1', 'p2']) e = moveImpostor(e, who, { type: 'request-vote' })
  assert.throws(() => closeImpostorVoting(e), /não há votos/)
  e = moveImpostor(e, 'p0', { type: 'vote', target: e.impostor })
  const closed = closeImpostorVoting(e)
  assert.equal(e.state.phase, 'vote')
  assert.equal(closed.state.phase, 'result')
  assert.equal(closed.state.result.counts[e.impostor], 1)
  assert.ok(parseImpostorState(closed.state))
  const next = createImpostor('p0', players, { ...defaultImpostorSettings, mode: 'impostor', theme: 'Games' })
  assert.notEqual(next.state.gameId, closed.state.gameId)
  assert.equal(next.state.phase, 'talk')
  assert.equal(next.state.theme, 'Games')
  assert.equal(next.secrets[next.impostor].word, 'IMPOSTOR')
  assert.deepEqual(next.state.voted, [])
})
test('Impostor themes supply distinct, valid related pairs and preserve custom pairs', () => {
  const seen = new Set()
  for (const [theme, pool] of Object.entries(WORD_PAIRS)) {
    assert.ok(pool.length >= 25, theme)
    for (const pair of pool) {
      const words = pair.map(cleanWord).sort()
      const key = words.join('|')
      assert.ok(words[0] && words[1] && words[0] !== words[1], pair.join(' / '))
      assert.ok(pair.every((word) => word.length <= 60), pair.join(' / '))
      assert.ok(!seen.has(key), pair.join(' / '))
      seen.add(key)
    }
    const e = createImpostor('p0', players, { ...defaultImpostorSettings, theme })
    assert.ok(pool.some((pair) => pair.includes(e.word) && pair.includes(e.otherWord)))
  }
  assert.ok(seen.size >= 300)
  assert.throws(() => createImpostor('p0', players, { ...defaultImpostorSettings, customPairs: 'Açaí | Açai' }), /um par/)
})
test('a tied vote has no false accused winner; custom word pairs are validated', () => {
  let e = createImpostor('p0', players.slice(0, 4), {
    ...defaultImpostorSettings,
    customPairs: 'Homem de Ferro | Homem-Aranha',
  })
  for (let i = 0; i < 3; i++)
    e = moveImpostor(e, `p${i}`, { type: 'request-vote' })
  for (let i = 0; i < 4; i++)
    e = moveImpostor(e, `p${i}`, { type: 'vote', target: i < 2 ? 'p0' : 'p1' })
  assert.equal(e.state.result.accused.length, 2)
  assert.equal(e.state.result.caught, false)
  assert.throws(() =>
    createImpostor('p0', players, {
      ...defaultImpostorSettings,
      customPairs: 'inválido',
    }),
  )
})
test('spectators cannot request or vote; an absent impostor ends the round', () => {
  const e = createImpostor('p0', players, defaultImpostorSettings)
  assert.throws(() => moveImpostor(e, 'outsider', { type: 'request-vote' }))
  assert.equal(
    syncImpostor(
      e,
      players.filter((p) => p.identity !== e.impostor),
    ).state.phase,
    'result',
  )
})
test('Gartic: words and choices are private; public hints contain no letters', () => {
  let e = createGartic('p0', players, defaultGarticSettings, 1000)
  assert.ok(e.secrets.p0.choices.length)
  assert.equal(e.secrets.p1.choices.length, 0)
  const word = e.choices[0]
  e = moveGartic(e, 'p0', { type: 'choose', word }, 2000)
  assert.equal(e.state.phase, 'drawing')
  assert.equal(e.secrets.p0.word, word)
  assert.equal(e.secrets.p1.word, '')
  assert.ok(!JSON.stringify(e.state).includes(`"${word}"`))
  assert.ok(parseGarticState(e.state))
})
test('correct guesses ignore case/accents, give points once and never leak answer in chat', () => {
  let e = createGartic(
    'p0',
    players,
    { ...defaultGarticSettings, customWords: 'Café' },
    0,
  )
  e = moveGartic(e, 'p0', { type: 'choose', word: 'Café' }, 1000)
  e = moveGartic(e, 'p1', { type: 'guess', text: 'CAFE' }, 2000)
  assert.ok(e.state.players[1].score > 0)
  assert.equal(e.state.messages[0].text, 'Acertou!')
  assert.throws(() =>
    moveGartic(e, 'p1', { type: 'guess', text: 'café' }, 3000),
  )
  assert.throws(() =>
    moveGartic(e, 'p0', { type: 'guess', text: 'café' }, 3000),
  )
})
test('last correct guess reveals answer; timed break advances the next artist', () => {
  let e = createGartic(
    'p0',
    players.slice(0, 2),
    { ...defaultGarticSettings, rounds: 1 },
    0,
  )
  e = moveGartic(e, 'p0', { type: 'choose', word: e.choices[0] }, 1000)
  e = moveGartic(e, 'p1', { type: 'guess', text: e.word }, 2000)
  assert.equal(e.state.phase, 'roundEnd')
  assert.ok(e.state.reveal)
  e = moveGartic(e, 'p0', { type: 'tick' }, 10000)
  assert.equal(e.state.actor, 'p1')
  assert.equal(e.state.phase, 'choosing')
})
test('timeouts cannot be accelerated by a peer; all drawing turns end the match', () => {
  let e = createGartic(
    'p0',
    players.slice(0, 2),
    { ...defaultGarticSettings, rounds: 1 },
    0,
  )
  assert.throws(() => moveGartic(e, 'p1', { type: 'tick' }, 40000))
  e = moveGartic(e, 'p0', { type: 'tick' }, 50000)
  assert.equal(e.state.phase, 'drawing')
  for (let i = 0; i < 2; i++) {
    e = moveGartic(e, e.state.actor, { type: 'finish-drawing' }, 100000)
    e = moveGartic(e, e.state.actor, { type: 'next' }, 110000)
    if (e.state.phase === 'choosing')
      e = moveGartic(
        e,
        e.state.actor,
        { type: 'choose', word: e.choices[0] },
        120000,
      )
  }
  assert.equal(e.state.phase, 'finished')
})
test('telephone: initial phrase, private drawing prompt, description and final album', () => {
  let e = createGartic(
    'p0',
    players.slice(0, 3),
    { ...defaultGarticSettings, mode: 'telephone' },
    0,
  )
  assert.equal(e.state.phase, 'prompt')
  e = moveGartic(e, 'p0', { type: 'guess', text: 'Um kiwi na lua' }, 1000)
  assert.equal(e.state.phase, 'drawing')
  assert.equal(e.secrets.p1.word, 'Um kiwi na lua')
  assert.equal(e.secrets.p2.word, '')
  assert.ok(!JSON.stringify(e.state).includes('Um kiwi na lua'))
  const board = e.state.boardId
  e = moveGartic(e, 'p1', { type: 'finish-drawing' }, 2000)
  assert.equal(e.state.phase, 'guessing')
  assert.equal(e.state.boardId, board)
  assert.equal(e.state.boardArtist, 'p1')
  e = moveGartic(e, 'p2', { type: 'guess', text: 'Um astronauta verde' }, 3000)
  assert.equal(e.state.phase, 'finished')
  assert.equal(e.state.resultAlbum.length, 3)
  assert.equal(e.state.resultAlbum[0].text, 'Um kiwi na lua')
  assert.ok(parseGarticState(e.state))
})
test('optout removes players and skips an absent artist without leaving the call', () => {
  let e = createGartic('p0', players, defaultGarticSettings)
  e = moveGartic(e, 'p0', { type: 'choose', word: e.choices[0] })
  e = syncGartic(e, players.slice(1))
  assert.equal(e.state.phase, 'roundEnd')
  assert.equal(e.state.players.length, 4)
  assert.throws(() => moveGartic(e, 'p0', { type: 'guess', text: 'inválido' }))
})
test('settings and wire readers reject invalid bounds and unknown phases', () => {
  assert.equal(
    readGarticSettings({ ...defaultGarticSettings, seconds: -1 }),
    null,
  )
  assert.equal(
    readImpostorSettings({ ...defaultImpostorSettings, mode: 'leak' }),
    null,
  )
  assert.equal(parseGarticState({}), null)
  assert.equal(parseImpostorState({}), null)
})
test('the room controller advances after the drawing artist opts out, even as a spectator', () => {
  let e = createGartic('p0', players, defaultGarticSettings, 0)
  e = moveGartic(e, 'p0', { type: 'choose', word: e.choices[0] }, 1000)
  e = syncGartic(e, players.slice(1), 2000)
  assert.equal(e.state.phase, 'roundEnd')
  e = moveGartic(e, 'p0', { type: 'tick' }, 10000)
  assert.equal(e.state.phase, 'choosing')
  assert.ok(e.state.players.some((p) => p.identity === e.state.actor))
})

test('Gartic mantém a lista personalizada fora do estado público, inclusive no próximo turno', () => {
  const settings = { ...defaultGarticSettings, customWords: 'Capivara secreta' }
  let game = createGartic('p0', players, settings)
  for (const actor of ['p0', 'p1']) {
    assert.deepEqual(game.secrets[actor].choices, ['Capivara secreta'])
    assert.equal(game.state.wordShape, '')
    assert.equal(JSON.stringify(game.state).includes(settings.customWords), false)
    game = moveGartic(game, actor, { type: 'choose', word: settings.customWords })
    assert.equal(JSON.stringify(game.state).includes(settings.customWords), false)
    game = moveGartic(game, actor, { type: 'finish-drawing' })
    assert.equal(game.state.reveal, settings.customWords)
    game = moveGartic(game, actor, { type: 'next' })
  }
})

test('quem sai deixa de receber a palavra do Impostor ou as escolhas do Gartic', () => {
  const impostor = createImpostor('p0', players, defaultImpostorSettings)
  const removed = players.find((p) => p.identity !== impostor.impostor).identity
  const next = syncImpostor(impostor, players.filter((p) => p.identity !== removed))
  assert.equal(next.state.phase, 'talk')
  assert.equal(next.secrets[removed].word, '')
  assert.ok(impostor.secrets[removed].word)
  const gartic = createGartic('p0', players, defaultGarticSettings)
  assert.deepEqual(syncGartic(gartic, players.slice(1)).secrets.p0, { word: '', choices: [] })
})

test('saída de quem desenhou por último não reabre o placar final do Gartic', () => {
  let game = createGartic('p0', players, { ...defaultGarticSettings, rounds: 1 })
  for (const { identity } of players) {
    game = moveGartic(game, identity, { type: 'choose', word: game.choices[0] })
    game = moveGartic(game, identity, { type: 'finish-drawing' })
    game = moveGartic(game, identity, { type: 'next' })
  }
  const after = syncGartic(game, players.slice(0, -1))
  assert.equal(after.state.phase, 'finished')
  assert.equal(after.state.deadline, 0)
  assert.deepEqual(after.state.players, game.state.players)
})

test('Gartic e Impostor aceitam até doze pessoas e respeitam os mínimos de cada modo', () => {
  const group = Array.from({ length: 13 }, (_, i) => ({ identity: `p${i}`, name: `Pessoa ${i}` }))
  for (const [create, settings, min] of [
    [createImpostor, defaultImpostorSettings, 3],
    [createGartic, defaultGarticSettings, 2],
    [createGartic, { ...defaultGarticSettings, mode: 'telephone' }, 3],
  ]) {
    assert.throws(() => create('p0', group.slice(0, min - 1), settings))
    assert.throws(() => create('p0', group, settings))
    for (const size of [min, 12])
      assert.equal(create('p0', group.slice(0, size), settings).state.players.length, size)
  }
})
