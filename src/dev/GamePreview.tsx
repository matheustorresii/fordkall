import { useState, type ComponentProps } from 'react'
import { ExplodingKiwiStage } from '../components/Games/ExplodingKiwiStage'
import type { useRoomExplodingKiwi, KiwiCard, KiwiCardType, KiwiRoomState } from '../hooks/useRoomExplodingKiwi'
import type { ParticipantMedia } from '../types'
import { Icon } from '../components/ui/Icon'
import { BrandMark } from '../components/ui/BrandMark'
import { kiwiCardTitle } from '../games/kiwiCards'
import { TheMindStage } from '../components/Games/TheMindStage'
import { TrucoPreview } from './TrucoPreview'
import { ItoGameStage } from '../components/Games/ItoGameStage'
import type { MindRoomState } from '../hooks/useRoomMind'
import type { ItoRoomState } from '../hooks/useRoomIto'
import { KiwiNetworkChecks } from './KiwiNetworkChecks'
import { defaultItoSettings, isItoOrderCorrect, itoCardCounts, itoNextProgress, itoPlaceCard, itoRequiredVotes, itoRoundTopic, itoTableReady, type ItoSettings } from '../games/itoRules'
import { ItoNetworkChecks } from './ItoNetworkChecks'
import { LargeGameNetworkChecks } from './LargeGameNetworkChecks'
import { MindNetworkChecks } from './MindNetworkChecks'
import { PokerPreview } from './PokerPreview'
import { OdinPreview } from './OdinPreview'
import { OdinNetworkChecks } from './OdinNetworkChecks'
import { CoupPreview } from './CoupPreview'
import { CoupNetworkChecks } from './CoupNetworkChecks'
import { PokerNetworkChecks } from './PokerNetworkChecks'
import { RoomGamesHub } from '../components/Games/RoomGamesHub'
import { CodenamesPreview } from './CodenamesPreview'
import { CodenamesNetworkChecks } from './CodenamesNetworkChecks'
import { TrucoNetworkChecks } from './TrucoNetworkChecks'
import { GameParticipationChecks } from './GameParticipationChecks'
import { RecoveryNetworkChecks } from './RecoveryNetworkChecks'

export const previewParticipants: ParticipantMedia[] = ['frangoelho 2', 'luisalgaelalves76', 'gabriela kaori', 'torres mobile', 'Um nome bastante comprido para testar', 'Kiwi', 'Pandinha', 'Amigo da call'].map((name, index) => ({
  id: `p${index}`, name, isLocal: index === 0, cameraEnabled: false, microphoneMuted: false,
  appearance: { nameColor: '#d8e3cf', nameFont: 'mono', theme: 'lime', accentColor: '#b5d789', avatarFrame: 'none' },
}))
const card = (type: KiwiCardType, index: number): KiwiCard => ({ id: `${type}-${index}`, type })
const startingHand: KiwiCard[] = ['leaf-helmet', 'see-future-3', 'personal-attack', 'favor', 'kiwi-cat-a', 'kiwi-cat-a', 'shuffle', 'attack'].map((type, index) => card(type as KiwiCardType, index))
const future = [card('kiwi-burst', 100), card('skip', 101), card('favor', 102)]
const initialState = (count: number): KiwiRoomState => ({
  gameId: 'preview', controllerIdentity: 'p0', revision: 1, phase: 'playing', expansions: [], excludedCards: [],
  players: previewParticipants.slice(0, count).map((person, index) => ({ identity: person.id, name: person.name, alive: true, handCount: index === 0 ? 8 : 4 + index })),
  currentPlayerIdentity: 'p0', turnsRemaining: 1, direction: 1, deckCount: 31,
  discard: [{ ...card('attack', 91), playedByIdentity: 'p1' }, { ...card('skip', 92), playedByIdentity: 'p0' }],
  pendingDefenseIdentity: '', pendingDefenseTurnIdentity: '', pendingDefenseType: '', pendingAction: null, prompt: null, pendingFavor: null,
  barkingOwnerIdentity: '', winnerIdentity: '', lastAction: 'Jogue uma ação ou compre para encerrar seu turno.',
})
const initialMind = (count: number): MindRoomState => ({ gameId: 'mind-preview', controllerIdentity: 'p0', revision: 1, phase: 'playing', players: previewParticipants.slice(0, Math.min(count, 4)).map((person, index) => ({ identity: person.id, name: person.name, cardsRemaining: index === 1 ? 1 : 2 })), level: 2, maxLevel: 12, lives: 2, maxLives: 4, shurikens: 1, played: [8, 17, 35], shurikenVotes: [], lastMistake: null, lastEvent: 'luisalgaelalves76 jogou uma carta.' })
const initialIto = (count: number, extras = 2, settings: ItoSettings = defaultItoSettings): ItoRoomState => {
  const counts = itoCardCounts(count, extras, settings.targetCards)
  const players = previewParticipants.slice(0, count).map((person, index) => ({ identity: person.id, name: person.name, cardCount: counts[index]! }))
  const clues = ['Mandar mensagem no grupo errado', 'Dar tchau para quem não estava falando com você', 'Cair na frente de todo mundo', 'Errar o nome da pessoa', 'Microfone aberto na reunião', 'Tropeçar', 'Esquecer a fala', 'Áudio no viva-voz']
  const cards = players.flatMap((person, index) => Array.from({ length: person.cardCount }, (_, card) => ({ id: `${person.identity}-card-${card}`, ownerIdentity: person.identity, clue: card ? 'Fazer isso de novo, com todo mundo olhando' : clues[index]! })))
  return { gameId: crypto.randomUUID(), controllerIdentity: 'p0', revision: 1, phase: 'order', topic: 'De pouco a muito constrangedor', players, cards, order: cards.map((card) => card.id), orderVersion: 0, revealVotes: [], roundNumber: extras + 1, extraCards: extras, settings: { ...settings } }
}
const itoPreviewNumbers = (state: ItoRoomState) => Object.fromEntries(state.cards.map((card, index) => [card.id, Math.round((index + 1) * 100 / (state.cards.length + 1))]))

export const GamePreview = () => {
  const [kind, setKind] = useState(new URLSearchParams(window.location.search).get('game-preview') || 'kiwi')
  const [count, setCount] = useState(5)
  const [state, setState] = useState(initialState(5))
  const [hand, setHand] = useState(startingHand)
  const [peek, setPeek] = useState<KiwiCard[]>([])
  const [peekId, setPeekId] = useState('')
  const [error, setError] = useState('')
  const [lastCommand, setLastCommand] = useState('')
  const [mindState, setMindState] = useState(initialMind(4))
  const [mindHand, setMindHand] = useState([61, 92])
  const [itoState, setItoState] = useState(initialIto(5))
  const reveal = () => { setPeek(future); setPeekId(crypto.randomUUID()) }
  const game: ReturnType<typeof useRoomExplodingKiwi> = {
    state, hand, peek, peekId, stash: [], error, clearError: () => setError(''), participantCount: count,
    isController: true, isPlaying: true, isMyTurn: state.currentPlayerIdentity === 'p0', isPendingDefense: state.pendingDefenseIdentity === 'p0', isPendingFavor: false,
    start: () => { setState(initialState(count)); setHand(startingHand); return true }, reset: () => { setState((value) => ({ ...value, phase: 'lobby', prompt: null })); setPeek([]); return true },
    draw: () => { setState((value) => ({ ...value, deckCount: value.deckCount - 1, currentPlayerIdentity: 'p1' })); setHand((items) => [...items, card('kiwi-cat-b', Date.now())]); setPeek([]); return true },
    play: (ids, target) => {
      const selected = hand.filter((item) => ids.includes(item.id)); setLastCommand(`${selected.map((item) => item.type).join(',')} → ${target || 'SEM ALVO'}`)
      setHand((items) => items.filter((item) => !ids.includes(item.id)))
      setState((value) => ({ ...value, discard: [...value.discard, ...selected.map((item) => ({ ...item, playedByIdentity: 'p0' }))], lastAction: `frangoelho 2 jogou ${selected[0] ? kiwiCardTitle(selected[0].type) : 'combo'}.` }))
      if (selected[0]?.type === 'see-future-3') reveal()
      return true
    },
    defuse: () => { setState((value) => ({ ...value, pendingDefenseIdentity: '', pendingDefenseType: '' })); return true },
    favor: () => true, nope: () => true,
    choose: () => { setState((value) => ({ ...value, prompt: null })); setPeek([]); return true }, cardTitle: kiwiCardTitle,
  }
  const mindGame: ComponentProps<typeof TheMindStage>['game'] = { state: mindState, hand: mindHand, error: '', clearError: () => {}, participantCount: mindState.players.length, start: () => { setMindState(initialMind(count)); setMindHand([61,92]); return true }, play: (value) => { setMindHand((items) => items.filter((item) => item !== value)); setMindState((current) => ({ ...current, played: [...current.played, value], players: current.players.map((player) => player.identity === 'p0' ? { ...player, cardsRemaining: player.cardsRemaining - 1 } : player) })); return true }, voteShuriken: () => { setMindState((current) => ({ ...current, shurikenVotes: ['p0'] })); return true }, nextLevel: () => { setMindState((current) => ({ ...current, phase: 'playing', level: current.level + 1, played: [] })); return true }, reset: () => { setMindState((current) => ({ ...current, phase: 'lobby' })); return true } }
  const itoGame: ComponentProps<typeof ItoGameStage>['game'] = {
    state: itoState, localCards: itoState.cards.filter((card) => card.ownerIdentity === 'p0').map((card) => ({ cardId: card.id, value: itoPreviewNumbers(itoState)[card.id]! })), error: '', clearError: () => {}, isController: true, participantCount: count, isParticipating: true,
    start: (settings = defaultItoSettings, topic = '') => { const next = initialIto(count, 0, settings); setItoState({ ...next, topic: itoRoundTopic(topic), phase: 'clue', order: next.cards.map(() => null), cards: next.cards.map((card) => ({ ...card, clue: '' })) }); return true },
    submitClue: (cardId, clue) => { setItoState((current) => { const cards = current.cards.map((card) => card.id === cardId ? { ...card, clue } : card); return { ...current, cards, phase: itoTableReady(cards, current.order) ? 'order' : 'clue', orderVersion: current.orderVersion + 1, revealVotes: [] } }); return true },
    placeCard: (cardId, slot) => { setItoState((current) => { const order = itoPlaceCard(current.order, cardId, slot); return !order ? current : { ...current, order, phase: itoTableReady(current.cards, order) ? 'order' : 'clue', orderVersion: current.orderVersion + 1, revealVotes: [] } }); return true },
    moveCard: (cardId, offset) => { setItoState((current) => { const order = itoPlaceCard(current.order, cardId, current.order.indexOf(cardId) + offset); return !order ? current : { ...current, order, phase: itoTableReady(current.cards, order) ? 'order' : 'clue', orderVersion: current.orderVersion + 1, revealVotes: [] } }); return true },
    voteReveal: (approved) => { setItoState((current) => { const revealVotes = current.revealVotes.filter((id) => id !== 'p0'); if (approved) revealVotes.push('p0'); const numbers = itoPreviewNumbers(current), succeeded = isItoOrderCorrect(current.order, numbers); return revealVotes.length < itoRequiredVotes(current.settings.revealRule, count) ? { ...current, revealVotes } : { ...current, revealVotes, phase: 'revealed', succeeded, campaignWon: succeeded && current.extraCards === count * (current.settings.targetCards - 1), numbers } }); return true },
    nextRound: (topic = '') => { const extras = itoNextProgress(itoState.extraCards, Boolean(itoState.succeeded), itoState.settings.lossRule, count * (itoState.settings.targetCards - 1)); const next = initialIto(count, extras, itoState.settings); setItoState({ ...next, topic: itoRoundTopic(topic, itoState.topic), roundNumber: itoState.roundNumber + 1, phase: 'clue', order: next.cards.map(() => null), cards: next.cards.map((card) => ({ ...card, clue: '' })) }); return true },
    reset: () => { setItoState((current) => ({ ...current, gameId: '', phase: 'lobby', cards: [], order: [], players: [] })); return true },
  }
  if (kind === 'large-checks') return <LargeGameNetworkChecks />
  if (kind === 'odin-checks') return <OdinNetworkChecks />
  if (kind === 'checks') return <KiwiNetworkChecks />
  if (kind === 'recovery-checks') return <RecoveryNetworkChecks />
  if (kind === 'participation-checks') return <GameParticipationChecks />
  if (kind === 'participation') return <GameParticipationChecks interactive />
  if (kind === 'ito-checks') return <ItoNetworkChecks />
  if (kind === 'mind-checks') return <MindNetworkChecks />
  if (kind === 'poker-checks') return <PokerNetworkChecks />
  if (kind === 'truco-checks') return <TrucoNetworkChecks />
  if (kind === 'coup-checks') return <CoupNetworkChecks />
  if (kind === 'codenames-checks') return <CodenamesNetworkChecks />
  return <main className="call-shell call-shell--games-open">
    <header className="call-header"><button className="brand brand--compact call-home-button" type="button"><BrandMark /><h1>FORD KALL</h1></button><div className="call-header__actions">{(['users', 'music', 'gamepad', 'chat'] as const).map((name) => <button aria-label={name} className="participants-toggle" key={name} type="button"><Icon name={name} /></button>)}<div className="connection-pill connection-pill--connected"><i /></div></div></header>
    <div className="call-workspace">{kind === 'hub' ? <RoomGamesHub onSelectViracor={() => location.assign('?design-preview&players=15&game=viracor')} onSelectSintonia={() => location.assign('?design-preview&players=15&game=sintonia')} onSelectOdin={() => setKind('odin')} onSelectGartic={() => location.assign('?party-preview=gartic')} onSelectImpostor={() => location.assign('?party-preview=impostor')} itoActive={false} itoPlayers={0} kiwiActive={false} kiwiPlayers={0} trucoActive={false} trucoPlayers={0} mindActive={false} mindPlayers={0} pokerActive={false} pokerPlayers={0} coupActive={false} coupPlayers={0} codenamesActive={false} codenamesPlayers={0} onSelectCodenames={() => setKind('codenames')} onSelectCoup={() => setKind('coup')} onSelectIto={() => setKind('ito')} onSelectKiwi={() => setKind('kiwi')} onSelectTruco={() => setKind('truco')} onSelectMind={() => setKind('mind')} onSelectPoker={() => setKind('poker')} onExit={() => setLastCommand('Voltar para call')} /> : kind === 'odin' ? <OdinPreview participants={previewParticipants} onOpenGameHub={() => setKind('hub')} /> : kind === 'codenames' ? <CodenamesPreview participants={previewParticipants} onOpenGameHub={() => setKind('hub')} /> : kind === 'coup' ? <CoupPreview participants={previewParticipants} onOpenGameHub={() => setKind('hub')} /> : kind === 'poker' ? <PokerPreview participants={previewParticipants} onOpenGameHub={() => setKind('hub')} /> : kind === 'mind' ? <TheMindStage game={mindGame} participants={previewParticipants.slice(0, 4)} onExit={() => setLastCommand('Voltar para call')} onOpenGameHub={() => setKind('hub')} /> : kind === 'truco' ? <TrucoPreview participants={previewParticipants.slice(0, 4)} onOpenGameHub={() => setKind('hub')} /> : kind === 'ito' ? <ItoGameStage game={itoGame} participants={previewParticipants.slice(0, count)} onExit={() => setLastCommand('Voltar para call')} onOpenGameHub={() => setKind('hub')} /> : <ExplodingKiwiStage game={game} participants={previewParticipants.slice(0, count)} onExit={() => setLastCommand('Voltar para call')} onOpenGameHub={() => setKind('hub')} />}</div>
    <footer className="call-dock"><div className="call-dock__group">{(['micOff', 'cameraOff', 'headphones', 'screen', 'settings', 'leave'] as const).map((name) => <button aria-label={name} className="call-control" key={name} type="button"><span className="call-control__icon"><Icon name={name} /></span><span>{name}</span></button>)}</div></footer>
    {!new URLSearchParams(window.location.search).has('clean') && <details style={{ position: 'fixed', bottom: 10, left: 10, zIndex: 100, maxWidth: 230, borderRadius: 8, background: '#17231edc', padding: 7, font: '11px system-ui', color: '#dcdecf' }}><summary>Prévia de desenvolvimento</summary><div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', paddingTop: 6 }}>
      {['hub','odin','codenames','coup','poker','kiwi','mind','truco','ito'].map((value) => <button key={value} onClick={() => setKind(value)} type="button">{value}</button>)}
      {[2, 3, 5, 8].map((value) => <button key={value} onClick={() => { setCount(value); setState(initialState(Math.min(value, 5))); setHand(startingHand); setPeek([]); setItoState(initialIto(value)); setMindState(initialMind(value)) }} type="button">{value} pessoas</button>)}
      <button onClick={() => { setHand(startingHand); setState(initialState(count)); setPeek([]) }} type="button">Restaurar</button>
      <button onClick={reveal} type="button">Futuro</button>
      <button onClick={() => { reveal(); setState((value) => ({ ...value, prompt: { kind: 'reorder', actorIdentity: 'p0', targetIdentity: 'p0', queue: [], label: 'A primeira carta será a próxima compra.', count: 3 } })) }} type="button">Reordenar</button>
      <button onClick={() => setState((value) => ({ ...value, pendingDefenseIdentity: 'p0', pendingDefenseType: 'kiwi-burst', players: value.players.map((person) => person.identity === 'p0' ? { ...person, explosionCard: card('kiwi-burst', 55) } : person) }))} type="button">Defesa</button>
      <button onClick={() => setState((value) => ({ ...value, prompt: { kind: 'favor', actorIdentity: 'p1', targetIdentity: 'p0', queue: [], label: 'Escolha uma carta para entregar.', count: 1 } }))} type="button">Favor</button>
      <button onClick={() => setHand([...startingHand, ...startingHand.map((item) => ({ ...item, id: `${item.id}-extra` }))])} type="button">16 cartas</button>
      <button onClick={() => { setMindState((current) => ({ ...current, phase: 'level-result' })); setItoState((current) => ({ ...current, phase: 'clue', order: current.cards.map(() => null), cards: current.cards.map((card) => ({ ...card, clue: '' })) })) }} type="button">Próxima fase</button>
      <button onClick={() => setItoState((current) => ({ ...current, revealVotes: current.players.slice(1, itoRequiredVotes(current.settings.revealRule, count)).map((player) => player.identity) }))} type="button">Votos dos outros</button>
      <button onClick={() => { const next = initialIto(count, count); setItoState({ ...next, phase: 'clue', order: next.cards.map(() => null), cards: next.cards.map((card) => ({ ...card, clue: card.ownerIdentity === 'p0' ? '' : card.clue })) }) }} type="button">Duas cartas cada</button>
      <button onClick={() => setItoState((current) => { const cards = current.cards.map((card) => card.ownerIdentity === 'p0' ? card : { ...card, clue: initialIto(count, current.extraCards, current.settings).cards.find((item) => item.id === card.id)?.clue ?? 'Dica da outra pessoa' }); let order = [...current.order]; for (const card of cards.filter((card) => card.ownerIdentity !== 'p0' && !order.includes(card.id))) order = itoPlaceCard(order, card.id, order.indexOf(null)) ?? order; return { ...current, cards, order, phase: itoTableReady(cards, order) ? 'order' : 'clue' } })} type="button">Dicas dos outros</button>
    </div><output style={{ display: 'block', marginTop: 6 }}>{lastCommand}</output></details>}
  </main>
}
