export const ROUNDS = 7
export const VOTE_MS = 18_000
export const REVEAL_MS = 5_000

export type Choice = 0 | 1
export type Move = { type: 'vote'; choice: Choice }
export type Secret = { stepId: string; choice: Choice | null }
export const emptyPrivate: Secret = Object.freeze({ stepId: '', choice: null })
type Member = { identity: string; name: string }
type Question = { prompt: string; options: [string, string] }
type Result = { votes: [string[], string[]]; majority: Choice | null }
export interface State {
  gameId: string
  controllerIdentity: string
  revision: number
  stepId: string
  phase: 'lobby' | 'playing' | 'reveal' | 'finished'
  turnExpiresAt: number
  players: (Member & { score: number; away: boolean })[]
  round: number
  question: Question | null
  voted: string[]
  result: Result | null
  winners: string[]
  finishReason: '' | 'completed' | 'not-enough-players'
}
export interface Engine {
  state: State
  secrets: Record<string, Secret>
  deck: Question[]
}

// Pick one card per theme before shuffling so a match has seven distinct topics.
export const QUESTION_PACKS = [
  [
    ['Qual é a estrela da festa junina?', 'Milho na manteiga', 'Paçoca'],
    ['A batata frita acabou de chegar. O que vai junto?', 'Ketchup', 'Maionese verde'],
    ['No pacote de biscoito, o que acaba primeiro?', 'O recheio', 'As casquinhas'],
    ['Qual parte da lasanha é sua?', 'A quina crocante', 'O meio cheio de molho'],
    ['Só sobrou um espaço na mesa do café. Vai o quê?', 'Pão de queijo', 'Bolo de cenoura'],
    ['O que salva uma tarde de calor?', 'Açaí com banana', 'Picolé de limão'],
    ['Qual merece uma segunda fatia?', 'Pizza de ontem', 'Bolo de aniversário'],
    ['Como pede o pastel de feira?', 'Queijo puxando', 'Carne com azeitona'],
  ],
  [
    ['Hoje vale inventar uma regra na call. Qual?', 'Só falar cantando', 'Só responder com perguntas'],
    ['Que som anuncia sua entrada na call?', 'Aplausos de auditório', 'Barulho de nave pousando'],
    ['Onde a turma se encontra depois da meia-noite?', 'Na cozinha de alguém', 'Na última partida do dia'],
    ['Qual é o melhor jeito de contar uma fofoca?', 'Áudio com imitações', 'Ao vivo com um café'],
    ['Um amigo mandou “preciso te contar uma coisa”. E aí?', 'Ligo na hora', 'Espero o resto'],
    ['Qual seria a foto oficial da turma?', 'Todo mundo de pijama', 'Uma pose de capa de disco'],
    ['Quem escolhe a música da viagem?', 'Quem dirige', 'Quem canta mais alto'],
    ['A call de hoje virou um programa de TV. Qual?', 'Show de talentos', 'Investigação de mistérios'],
  ],
  [
    ['Qual poder você leva no bolso?', 'Pausar o tempo por 1 min', 'Voltar 10 segundos'],
    ['Qual talento você quer acordar tendo amanhã?', 'Tocar qualquer instrumento', 'Falar qualquer idioma'],
    ['Se as plantas falassem, qual você ouviria?', 'O cacto da sua mesa', 'A árvore mais velha da praça'],
    [
      'Você ganhou uma chave mágica. O que ela abre?',
      'Uma porta para a Lua',
      'Um atalho para qualquer praia',
    ],
    ['Qual seria o efeito de um espirro mágico?', 'Soltar confete', 'Trocar a cor do cabelo'],
    ['Quem você quer como ajudante?', 'Um robô que cozinha', 'Um fantasma que faz faxina'],
    ['Você pode conversar com um bicho. Qual?', 'Uma baleia viajante', 'Um gato que vive no telhado'],
    ['O que você faria se pudesse encolher por uma hora?', 'Passearia num carrinho', 'Moraria numa maquete'],
  ],
  [
    ['O jogo só tem um espaço na mochila. Leva o quê?', 'Mapa do tesouro', 'Poção de invisibilidade'],
    ['Qual é seu papel na dupla?', 'Explorar o mapa', 'Construir a base'],
    ['Como seria seu golpe especial?', 'Uma chuva de patinhos', 'Um furacão de meias'],
    ['O chefão está com um ponto de vida. E agora?', 'Vou pra cima', 'Salvo o jogo primeiro'],
    ['Quem vai narrar a partida decisiva?', 'Um locutor de futebol', 'Uma voz de documentário'],
    ['Qual fase merece uma segunda chance?', 'Corrida de carrinhos', 'Labirinto de espelhos'],
    [
      'Você achou uma passagem secreta. Aonde ela leva?',
      'Pra uma sala cheia de ouro',
      'Pra uma fase que ninguém viu',
    ],
    ['Qual recompensa vale mais no fim do jogo?', 'Um final secreto', 'Um traje absurdo'],
  ],
  [
    ['Apareceu um feriado surpresa. Pra onde vamos?', 'Uma cachoeira', 'Um chalé na serra'],
    ['Qual janela você quer para a viagem?', 'Trem cruzando montanhas', 'Avião por cima das nuvens'],
    ['Uma noite em um lugar diferente. Onde dormir?', 'Casa na árvore', 'Farol à beira-mar'],
    ['O dia amanheceu chuvoso. O que fazer?', 'Maratona no sofá', 'Passeio de guarda-chuva'],
    ['Qual detalhe faz um hotel ganhar cinco estrelas?', 'Café da manhã sem hora', 'Banheira com vista'],
    ['Você ganhou uma passagem só de ida. Pra onde?', 'Uma ilha sem carros', 'Uma cidade que nunca dorme'],
    ['Qual lembrança você traz da viagem?', 'Uma foto emoldurada', 'Uma receita nova'],
    [
      'Um sábado inteiro sem planos. Qual é a primeira parada?',
      'Feira de antiguidades',
      'Parque com pedalinho',
    ],
  ],
  [
    ['Qual seu papel num filme de mistério?', 'Detetive desconfiado', 'Testemunha que viu tudo'],
    ['Qual sessão de cinema é mais a sua cara?', 'Terror de luz apagada', 'Comédia com a turma toda'],
    ['Você só pode ver uma coisa nos créditos. O quê?', 'Erros de gravação', 'Cena secreta'],
    ['Se a vida tivesse trilha sonora, quem tocaria?', 'Uma banda de garagem', 'Uma orquestra inteira'],
    ['Qual ingresso você pega na bilheteria?', 'Primeira fila no teatro', 'Pista em um festival'],
    ['Qual trabalho você testaria por um dia?', 'Dublar um desenho', 'Dirigir um videoclipe'],
    ['Qual sessão vale repetir?', 'Rever o filme favorito', 'Ver uma estreia às cegas'],
    ['Tem karaokê no rolê. O que você canta?', 'Um pagode em coro', 'Um rock com solo de guitarra'],
  ],
  [
    ['Qual hábito você levaria pra uma casa nova?', 'Andar de meia', 'Andar descalço'],
    ['Quando toca o despertador, o que você faz?', 'Levanto no primeiro toque', 'Peço mais cinco minutos'],
    ['O que você quer encontrar no bolso da jaqueta?', 'Uma nota de vinte', 'Um bilhete antigo'],
    ['Qual cheiro traz a melhor lembrança?', 'Terra depois da chuva', 'Pão saindo do forno'],
    ['Seu sofá ganhou um botão novo. Pra que serve?', 'Chamar um cobertor', 'Trazer um lanche'],
    ['Qual seria o luxo da casa dos sonhos?', 'Uma biblioteca com escada', 'Uma piscina no terraço'],
    ['O que te faz perder a noção da hora?', 'Montar um quebra-cabeça', 'Organizar fotos antigas'],
    ['O que você prefere riscar da lista pra sempre?', 'Lavar louça', 'Dobrar roupa'],
  ],
  [
    ['Você abriu um negócio com a turma. Qual?', 'Café com jogos', 'Cinema a céu aberto'],
    ['Um animal virou prefeito. Em quem você votou?', 'Capivara tranquila', 'Arara cheia de ideias'],
    ['O elevador ganhou um andar secreto. O que tem lá?', 'Um fliperama', 'Um jardim nas nuvens'],
    ['Como você iria até a padaria?', 'Tapete voador', 'Patins a jato'],
    ['Qual recorde a turma tentaria quebrar?', 'Maior castelo de cartas', 'Maior fila de dominós'],
    ['Qual seria o mascote de uma estação espacial?', 'Uma tartaruga com foguete', 'Um polvo de capacete'],
    [
      'Você achou uma cápsula do tempo. O que tem dentro?',
      'Uma fita com vozes antigas',
      'Um álbum de figurinhas',
    ],
    ['Qual atração faltou no parque de diversões?', 'Roda-gigante com jantar', 'Montanha-russa de costas'],
  ],
] as const

const random = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0]! % n
function deal(): Question[] {
  const deck = QUESTION_PACKS.map((pack): Question => {
    const [prompt, a, b] = pack[random(pack.length)]!
    return { prompt, options: random(2) ? [a, b] : [b, a] }
  })
  for (let i = deck.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck.slice(0, ROUNDS)
}

export const emptyState = (controllerIdentity: string, revision = 0): State => ({
  gameId: '',
  controllerIdentity,
  revision,
  stepId: '',
  phase: 'lobby',
  turnExpiresAt: 0,
  players: [],
  round: 0,
  question: null,
  voted: [],
  result: null,
  winners: [],
  finishReason: '',
})

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null)
const fields = (v: unknown, keys: string[]): v is Record<string, unknown> =>
  isObject(v) && Object.keys(v).length === keys.length && keys.every((key) => Object.hasOwn(v, key))
const integer = (v: unknown, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max
const choice = (v: unknown): v is Choice => v === 0 || v === 1
const id = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^[a-zA-Z0-9_.:@-]{1,128}$/.test(v) &&
  !Object.hasOwn(Object.prototype, v) &&
  v !== 'prototype'
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v)
const validName = (v: unknown): v is string =>
  typeof v === 'string' && v.length <= 80 && !!v.trim() && !/[\u0000-\u001f\u007f\ud800-\udfff]/u.test(v)
const namesIn = (list: unknown, ids: Set<string>): list is string[] =>
  Array.isArray(list) &&
  list.length <= ids.size &&
  new Set(list).size === list.length &&
  Array.from(list).every((item) => ids.has(item))

const packs = new Map<string, { index: number; a: string; b: string }>()
QUESTION_PACKS.forEach((pack, index) => {
  for (const [prompt, a, b] of pack) packs.set(prompt, { index, a, b })
})
const validQuestion = (v: unknown): v is Question => {
  if (
    !fields(v, ['prompt', 'options']) ||
    typeof v.prompt !== 'string' ||
    !Array.isArray(v.options) ||
    v.options.length !== 2
  )
    return false
  const card = packs.get(v.prompt)
  const [a, b] = v.options
  return !!card && ((a === card.a && b === card.b) || (a === card.b && b === card.a))
}
const majorityOf = ([left, right]: Result['votes']): Choice | null =>
  left.length === right.length ? null : left.length > right.length ? 0 : 1
function leaders(players: State['players']) {
  const active = players.filter((p) => !p.away)
  const best = Math.max(0, ...active.map((p) => p.score))
  return best === 0 ? [] : active.filter((p) => p.score === best).map((p) => p.identity)
}
const earned = (result: Result, who: string) =>
  result.majority === null
    ? result.votes.some((side) => side.includes(who))
    : result.votes[result.majority].includes(who)

export function parseMove(v: unknown): Move | null {
  return fields(v, ['type', 'choice']) && v.type === 'vote' && choice(v.choice)
    ? { type: 'vote', choice: v.choice }
    : null
}

export function parsePrivate(v: unknown): Secret | null {
  if (!fields(v, ['stepId', 'choice'])) return null
  if (v.stepId === '' && v.choice === null) return emptyPrivate
  return uuid(v.stepId) && choice(v.choice) ? { stepId: v.stepId, choice: v.choice } : null
}

// The public packet can say who has voted. Only a resolved round can contain sides.
export function parseState(v: unknown): State | null {
  if (!fields(v, Object.keys(emptyState('')))) return null
  const s = v as unknown as State
  if (
    !id(s.controllerIdentity) ||
    !integer(s.revision) ||
    !integer(s.turnExpiresAt) ||
    !integer(s.round, ROUNDS) ||
    !Array.isArray(s.players) ||
    s.players.length > 15 ||
    !Array.isArray(s.voted) ||
    !Array.isArray(s.winners)
  )
    return null
  if (s.phase === 'lobby') {
    return s.gameId === '' &&
      s.stepId === '' &&
      !s.round &&
      !s.turnExpiresAt &&
      !s.players.length &&
      !s.voted.length &&
      !s.winners.length &&
      s.question === null &&
      s.result === null &&
      s.finishReason === ''
      ? emptyState(s.controllerIdentity, s.revision)
      : null
  }
  if (
    !uuid(s.gameId) ||
    !uuid(s.stepId) ||
    s.gameId === s.stepId ||
    !s.round ||
    s.players.length < 3 ||
    !validQuestion(s.question) ||
    !['playing', 'reveal', 'finished'].includes(s.phase)
  )
    return null
  const ids = new Set<string>(),
    active = new Set<string>()
  for (const p of s.players) {
    if (
      !fields(p, ['identity', 'name', 'score', 'away']) ||
      !id(p.identity) ||
      ids.has(p.identity) ||
      !validName(p.name) ||
      !integer(p.score, s.round) ||
      typeof p.away !== 'boolean'
    )
      return null
    ids.add(p.identity)
    if (!p.away) active.add(p.identity)
  }
  if (!namesIn(s.voted, ids) || !namesIn(s.winners, active)) return null
  if (s.phase === 'finished') {
    if (s.turnExpiresAt !== 0) return null
    if (s.finishReason === 'completed') {
      const expected = leaders(s.players)
      if (
        s.round !== ROUNDS ||
        !s.result ||
        active.size < 3 ||
        s.winners.length !== expected.length ||
        expected.some((who) => !s.winners.includes(who))
      )
        return null
    } else if (s.finishReason !== 'not-enough-players' || active.size >= 3 || s.winners.length) return null
  } else if (s.finishReason !== '' || s.winners.length || !s.turnExpiresAt || active.size < 3) return null

  if (s.result === null) {
    if (
      s.phase === 'reveal' ||
      (s.phase === 'finished' && s.voted.length) ||
      (s.phase === 'playing' && s.voted.length >= active.size) ||
      s.voted.some((who) => !active.has(who)) ||
      s.players.some((p) => p.score >= s.round)
    )
      return null
  } else {
    const result = s.result
    if (
      s.phase === 'playing' ||
      !fields(result, ['votes', 'majority']) ||
      !Array.isArray(result.votes) ||
      result.votes.length !== 2 ||
      !namesIn(result.votes[0], ids) ||
      !namesIn(result.votes[1], ids) ||
      result.majority !== majorityOf(result.votes)
    )
      return null
    const all = [...result.votes[0], ...result.votes[1]]
    if (all.length !== s.voted.length || !namesIn(all, new Set(s.voted))) return null
    for (const p of s.players) {
      const prior = p.score - Number(earned(result, p.identity))
      if (prior < 0 || prior >= s.round) return null
    }
  }
  return structuredClone(s)
}

// Check a restored authority independently of the public packet. The controller
// distributes votes but need not be a player. No other ballot store is needed.
export function parseEngine(v: unknown): Engine | null {
  if (!fields(v, ['state', 'secrets', 'deck']) || !isObject(v.secrets) || !Array.isArray(v.deck)) return null
  const state = parseState(v.state)
  if (!state || Object.keys(v.secrets).length !== state.players.length) return null
  const secrets: Record<string, Secret> = {}
  for (const { identity } of state.players) {
    const secret = parsePrivate(v.secrets[identity])
    if (!secret) return null
    const voted = state.phase === 'playing' && state.voted.includes(identity)
    if (voted ? secret.stepId !== state.stepId : secret.choice !== null) return null
    secrets[identity] = { ...secret }
  }
  if (state.phase === 'lobby' || state.phase === 'finished')
    return v.deck.length ? null : { state, secrets, deck: [] }
  if (v.deck.length !== ROUNDS || !Array.from(v.deck).every(validQuestion)) return null
  const deck = v.deck as Question[]
  if (new Set(deck.map((q) => packs.get(q.prompt)!.index)).size !== ROUNDS) return null
  const question = deck[state.round - 1]!
  if (question.prompt !== state.question?.prompt || question.options[0] !== state.question.options[0])
    return null
  return { state, secrets, deck: structuredClone(deck) }
}

function checkTime(now: number) {
  if (!integer(now, Number.MAX_SAFE_INTEGER - VOTE_MS)) throw Error('O relógio da mesa está inválido.')
}
const clearChoices = (players: State['players']) =>
  Object.fromEntries(players.map(({ identity }) => [identity, { ...emptyPrivate }]))

function beginQuestion(e: Engine, now: number) {
  const s = e.state
  s.phase = 'playing'
  s.stepId = crypto.randomUUID()
  s.turnExpiresAt = now + VOTE_MS
  s.round++
  s.question = structuredClone(e.deck[s.round - 1]!)
  s.voted = []
  s.result = null
}

export function create(controllerIdentity: string, members: Member[], now = Date.now()): Engine {
  checkTime(now)
  if (!id(controllerIdentity)) throw Error('O responsável pela distribuição é inválido.')
  if (!Array.isArray(members) || members.length < 3 || members.length > 15)
    throw Error('Sintonia precisa de 3 a 15 pessoas.')
  const state = emptyState(controllerIdentity)
  const ids = new Set<string>()
  for (const member of members) {
    if (!member || !id(member.identity) || ids.has(member.identity) || !validName(member.name))
      throw Error('Confira os nomes e os participantes da mesa.')
    ids.add(member.identity)
    state.players.push({ identity: member.identity, name: member.name.trim(), score: 0, away: false })
  }
  state.gameId = crypto.randomUUID()
  const engine = { state, secrets: clearChoices(state.players), deck: deal() }
  beginQuestion(engine, now)
  return engine
}

function reveal(e: Engine, now: number) {
  const s = e.state
  const votes: Result['votes'] = [[], []]
  for (const { identity } of s.players) {
    const answer = e.secrets[identity]!.choice
    if (answer !== null) votes[answer].push(identity)
  }
  const result = { votes, majority: majorityOf(votes) }
  for (const p of s.players) if (earned(result, p.identity)) p.score++
  s.phase = 'reveal'
  s.stepId = crypto.randomUUID()
  s.turnExpiresAt = now + REVEAL_MS
  s.result = result
  e.secrets = clearChoices(s.players)
}

function finish(e: Engine, reason: 'completed' | 'not-enough-players') {
  const s = e.state
  s.phase = 'finished'
  s.stepId = crypto.randomUUID()
  s.turnExpiresAt = 0
  s.finishReason = reason
  s.winners = reason === 'completed' ? leaders(s.players) : []
  if (!s.result) s.voted = []
  e.secrets = clearChoices(s.players)
  e.deck = []
}

function copyEngine(input: Engine) {
  const copy = parseEngine(input)
  if (!copy) throw Error('A partida está fora de sincronia. Tente novamente.')
  return copy
}

export function move(engine: Engine, who: string, action: Move, now = Date.now()): Engine {
  checkTime(now)
  const vote = parseMove(action)
  if (!vote) throw Error('Escolha uma das duas opções.')
  const next = copyEngine(engine)
  const s = next.state
  if (s.phase !== 'playing' || now >= s.turnExpiresAt) throw Error('A votação desta pergunta já acabou.')
  if (!s.players.some((p) => p.identity === who && !p.away)) throw Error('Você está só assistindo.')
  if (s.voted.includes(who)) throw Error('Seu voto já foi registrado.')
  // A single step ID spans every simultaneous ballot. The transport checks
  // that ID before applying a move, even if several packets arrive together.
  next.secrets[who] = { stepId: s.stepId, choice: vote.choice }
  s.voted.push(who)
  if (s.voted.length === s.players.filter((p) => !p.away).length) reveal(next, now)
  return next
}

export function expire(engine: Engine, now = Date.now()): Engine {
  checkTime(now)
  const { turnExpiresAt } = engine.state
  if (!turnExpiresAt || now < turnExpiresAt) return engine
  const next = copyEngine(engine)
  if (next.state.phase === 'playing') reveal(next, now)
  else if (next.state.round === ROUNDS) finish(next, 'completed')
  else beginQuestion(next, now)
  return next
}

export function sync(engine: Engine, connected: Set<string>, now = Date.now()): Engine {
  checkTime(now)
  const state = engine.state
  if (
    state.phase === 'lobby' ||
    state.phase === 'finished' ||
    state.players.every((p) => p.away || connected.has(p.identity))
  )
    return engine
  const next = copyEngine(engine)
  const s = next.state
  for (const p of s.players) {
    if (!connected.has(p.identity)) {
      p.away = true
      next.secrets[p.identity] = { ...emptyPrivate }
    }
  }
  const active = s.players.filter((p) => !p.away).length
  // Only unpublished votes can be withdrawn. Points already shown stay put.
  if (active < 3) finish(next, 'not-enough-players')
  else if (s.phase === 'playing') {
    s.voted = s.voted.filter((who) => connected.has(who))
    if (s.voted.length === active || now >= s.turnExpiresAt) reveal(next, now)
  }
  return next
}
