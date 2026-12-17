import type { ItoRoomState } from '../hooks/useRoomIto'
import type { KiwiRoomState } from '../hooks/useRoomExplodingKiwi'
import type { MindRoomState } from '../hooks/useRoomMind'
import {
  codenamesPauseReason,
  codenamesTeamName,
  type CodenamesState,
} from './codenames.ts'
import { coupResponders, type CoupState } from './coup.ts'
import type { GameKind } from './gameParticipation'
import { kiwiPromptOwner } from './kiwiPrompts.ts'
import type { OdinState } from './odin'
import type { GarticState, ImpostorState } from './partyGames'
import { pokerLegalActions, type PokerState } from './poker.ts'
import {
  trucoCanPlay,
  trucoCanRaise,
  trucoCanRespond,
  trucoPaused,
  trucoPlayerAt,
  type TrucoRoomState,
} from './truco.ts'

interface GameStates {
  codenames: CodenamesState
  coup: CoupState
  gartic: GarticState
  impostor: ImpostorState
  ito: ItoRoomState
  kiwi: KiwiRoomState
  mind: MindRoomState
  viracor: import('./viracor').State
  sintonia: import('./sintonia').State
  odin: OdinState
  poker: PokerState
  truco: TrucoRoomState
}

export interface GameAttention {
  scope: string
  tone: 'turn' | 'action' | 'quiet'
  title: string
  detail?: string
  cue?: string
}

const quiet = (
  scope: string,
  title: string,
  detail?: string,
): GameAttention => ({ scope, tone: 'quiet', title, detail })
const turn = (scope: string, detail: string): GameAttention => ({
  scope,
  tone: 'turn',
  title: 'É sua vez!',
  detail,
  cue: 'turn',
})
const action = (
  scope: string,
  title: string,
  detail: string,
  cue?: string,
): GameAttention => ({ scope, tone: 'action', title, detail, cue })
const watching = (scope: string) => quiet(scope, 'Você está assistindo')
const nameOf = (
  players: { identity: string; name: string }[],
  id: string | undefined,
) => players.find((p) => p.identity === id)?.name ?? 'outro jogador'

export function gameAttention(
  kind: GameKind,
  states: GameStates,
  identity: string,
  codenamesKeyReady: boolean,
): GameAttention | null {
  const { gameId, phase } = states[kind]
  if (!gameId || phase === 'lobby') return null

  switch (kind) {
    case 'viracor': {
      const s = states.viracor
      const scope = gameId + ':' + s.stepId
      if (phase === 'finished') return quiet(scope, 'Partida encerrada')
      if (!s.players.some(p => !p.away && p.identity === identity)) return watching(scope)
      return s.current === identity
        ? turn(scope, 'Descarte uma carta ou compre e passe.')
        : quiet(scope, 'Vez de ' + nameOf(s.players, s.current))
    }
    case 'sintonia': {
      const s = states.sintonia
      const scope = gameId + ':' + s.stepId
      if (phase === 'finished') return quiet(scope, 'Placar final')
      if (phase === 'reveal') return quiet(scope, 'Votos revelados')
      if (!s.players.some(p => !p.away && p.identity === identity)) return watching(scope)
      return s.voted.includes(identity)
        ? quiet(scope, 'Voto enviado', 'Aguardando a turma.')
        : action(scope, 'Escolha uma opção', 'Seu voto fica em segredo até a revelação.', 'vote')
    }
    case 'odin': {
      const s = states.odin
      const scope = `${gameId}:${s.stepId}`
      if (s.phase !== 'playing') return quiet(scope, 'Mão encerrada')
      if (!s.players.some((p) => p.identity === identity && !p.away))
        return watching(scope)
      if (s.current === identity)
        return turn(
          scope,
          s.center.length
            ? 'Supere a mesa ou passe.'
            : 'Escolha as cartas para abrir a mesa.',
        )
      return quiet(scope, `Vez de ${nameOf(s.players, s.current)}`)
    }
    case 'truco': {
      const s = states.truco
      const scope = `${gameId}:${s.stepId}`
      if (s.phase !== 'playing') return quiet(scope, 'Mão encerrada')
      if (trucoPaused(s))
        return quiet(scope, 'Partida pausada', 'Aguardando reconexão.')
      if (!s.players.some((p) => p.identity === identity))
        return watching(scope)
      if (trucoCanRespond(s, identity)) {
        const options = trucoCanRaise(s, identity)
          ? 'Aceite, corra ou aumente.'
          : 'Aceite ou corra.'
        return action(
          scope,
          'Sua dupla precisa responder',
          `Aposta de ${s.pendingRaise!.targetStake} pontos. ${options}`,
          'raise',
        )
      }
      if (s.pendingRaise) return quiet(scope, 'Aguardando a outra dupla')
      if (trucoCanPlay(s, identity)) return turn(scope, 'Jogue uma carta.')
      return quiet(scope, `Vez de ${trucoPlayerAt(s)?.name ?? 'outro jogador'}`)
    }
    case 'poker': {
      const s = states.poker
      const scope = `${gameId}:${s.turnId}`
      if (s.phase === 'runout')
        return quiet(
          scope,
          'Apostas encerradas',
          'Acompanhe as cartas da mesa.',
        )
      if (s.phase !== 'playing') return quiet(scope, 'Mão encerrada')
      const me = s.players.find((p) => p.identity === identity)
      if (!me || me.away) return watching(scope)
      const legal = pokerLegalActions(s, identity)
      if (legal.active)
        return turn(
          scope,
          legal.canCheck
            ? 'Você pode dar check.'
            : 'Decida se quer cobrir a aposta.',
        )
      const detail = me.folded
        ? 'Você desistiu desta mão.'
        : me.allIn
          ? 'Você está all-in.'
          : undefined
      return quiet(scope, `Vez de ${nameOf(s.players, s.current)}`, detail)
    }
    case 'coup': {
      const s = states.coup
      const scope = `${gameId}:${s.stepId}`
      if (s.phase === 'finished') return quiet(scope, 'Partida encerrada')
      const me = s.players.find(
        (p) => p.identity === identity && p.influence > 0 && !p.away,
      )
      if (!me) return watching(scope)
      const p = s.pending
      const claimant = p?.claim === 'block' ? p.blocker : p?.actor
      if (s.phase === 'turn') {
        return s.current === identity
          ? turn(
              scope,
              me.coins >= 10
                ? 'Escolha quem vai receber o golpe.'
                : 'Escolha uma ação.',
            )
          : quiet(scope, `Vez de ${nameOf(s.players, s.current)}`)
      }
      if (s.phase === 'proof' && claimant === identity)
        return action(
          scope,
          'Responda à contestação',
          'Mostre uma carta ou perca uma influência.',
          'proof',
        )
      if (s.phase === 'lose-influence' && s.loss?.identity === identity)
        return action(
          scope,
          'Escolha uma influência',
          'Revele a carta que você vai perder.',
          'loss',
        )
      if (s.phase === 'exchange' && p?.actor === identity)
        return action(
          scope,
          'Escolha quais cartas manter',
          'Confirme a troca para continuar.',
          'exchange',
        )
      if (coupResponders(s).includes(identity)) {
        return s.phase === 'block-response'
          ? action(
              scope,
              'Você pode bloquear',
              'Bloqueie a ação ou deixe passar.',
              p?.target === identity ? 'block' : undefined,
            )
          : action(
              scope,
              'Você pode contestar',
              'Conteste a declaração ou deixe passar.',
            )
      }
      return quiet(scope, 'Aguardando a resposta da mesa')
    }
    case 'kiwi': {
      const s = states.kiwi
      // Playing a card can pause and then resume the same turn. A new revision alone is not a new turn.
      const scope = `${gameId}:${s.currentPlayerIdentity}:${s.turnsRemaining}`
      if (s.phase !== 'playing') return quiet(scope, 'Rodada encerrada')
      const me = s.players.find((p) => p.identity === identity && p.alive)
      if (!me) return watching(scope)
      if (s.pendingDefenseIdentity === identity) {
        return action(
          scope,
          'Defenda-se!',
          'Escolha como evitar a explosão.',
          `defend:${me.explosionCard?.id ?? s.pendingDefenseType}`,
        )
      }
      const prompt = s.prompt
      const owner = prompt ? kiwiPromptOwner(prompt) : undefined
      if (prompt && owner === identity) {
        const title =
          prompt.kind === 'favor' || prompt.kind === 'give'
            ? 'Escolha uma carta para entregar'
            : 'Conclua sua jogada'
        return action(
          scope,
          title,
          prompt.label,
          `choose:${prompt.kind}:${s.discard.at(-1)?.id ?? ''}`,
        )
      }
      const waitingFor =
        s.pendingDefenseIdentity || owner || s.pendingFavor?.toIdentity
      if (waitingFor)
        return quiet(scope, `Aguardando ${nameOf(s.players, waitingFor)}`)
      if (s.pendingAction) return quiet(scope, 'Aguardando reações à carta')
      if (s.currentPlayerIdentity === identity)
        return turn(
          scope,
          s.turnsRemaining > 1
            ? `${s.turnsRemaining} turnos restantes. Jogue ou compre.`
            : 'Jogue uma carta ou compre do monte.',
        )
      return quiet(
        scope,
        `Vez de ${nameOf(s.players, s.currentPlayerIdentity)}`,
      )
    }
    case 'codenames': {
      const s = states.codenames
      const scope = `${gameId}:${s.turn}:${s.turnTeam}:${s.phase}`
      if (s.phase === 'finished') return quiet(scope, 'Partida encerrada')
      const paused = codenamesPauseReason(s)
      if (paused) return quiet(scope, 'Partida pausada', paused)
      const me = s.players.find((p) => p.identity === identity && p.connected)
      if (!me?.team) return watching(scope)
      if (me.team !== s.turnTeam)
        return quiet(scope, `Vez da equipe ${codenamesTeamName(s.turnTeam)}`)
      if (s.phase === 'clue') {
        if (me.role !== 'spymaster')
          return quiet(scope, 'Aguarde a pista do seu mestre')
        if (!codenamesKeyReady)
          return quiet(scope, 'Sincronizando sua chave secreta…')
        return turn(scope, 'Dê a pista para sua equipe.')
      }
      return me.role === 'operative'
        ? action(
            scope,
            'Sua equipe está jogando',
            'Conversem e escolham uma palavra.',
            'guess',
          )
        : quiet(scope, 'Seus agentes estão escolhendo')
    }
    case 'gartic': {
      const s = states.gartic
      const scope = `${gameId}:${s.turn}`
      if (s.phase === 'finished' || s.phase === 'roundEnd')
        return quiet(scope, 'Rodada encerrada')
      if (!s.players.some((p) => p.identity === identity))
        return watching(scope)
      if (s.actor === identity) {
        if (s.phase === 'choosing')
          return turn(scope, 'Escolha a palavra para desenhar.')
        if (s.phase === 'drawing')
          return turn(scope, 'Você está com o lápis. Pode desenhar!')
        if (s.phase === 'prompt')
          return turn(scope, 'Escreva a frase que começa a história.')
        if (s.phase === 'guessing')
          return turn(scope, 'Descreva o desenho que recebeu.')
      }
      if (s.phase === 'drawing' && s.settings.mode !== 'telephone') {
        return s.guessed.includes(identity)
          ? quiet(scope, 'Você acertou!', 'Aguarde os outros palpites.')
          : action(
              scope,
              'Dê um palpite',
              `${nameOf(s.players, s.actor)} está desenhando.`,
              'guess',
            )
      }
      return quiet(scope, `Vez de ${nameOf(s.players, s.actor)}`)
    }
    case 'impostor': {
      const s = states.impostor
      if (s.phase === 'result') return quiet(gameId, 'Votação encerrada')
      if (!s.players.some((p) => p.identity === identity))
        return watching(gameId)
      if (s.phase === 'talk')
        return quiet(gameId, 'Rodada de pistas', 'Conversem pela call.')
      return s.voted.includes(identity)
        ? quiet(
            gameId,
            'Voto enviado',
            'Você pode mudar até a votação terminar.',
          )
        : action(
            gameId,
            'Vote no impostor',
            'Escolha quem você acha que é.',
            'vote',
          )
    }
    case 'ito': {
      const s = states.ito
      if (s.phase === 'revealed') return quiet(gameId, 'Números revelados')
      if (!s.players.some((p) => p.identity === identity))
        return watching(gameId)
      if (s.phase === 'order') {
        return s.revealVotes.includes(identity)
          ? quiet(gameId, 'Voto enviado', 'Aguardando os outros votos.')
          : action(
              gameId,
              'Vote para revelar',
              'Confiram a ordem das cartas primeiro.',
              'vote',
            )
      }
      const own = s.cards.filter((card) => card.ownerIdentity === identity)
      if (own.some((card) => card.clue && !s.order.includes(card.id)))
        return action(
          gameId,
          'Posicione sua carta',
          'Escolha um espaço do menor para o maior.',
        )
      if (own.some((card) => !card.clue))
        return action(
          gameId,
          'Dê sua dica',
          'Todo mundo pode enviar ao mesmo tempo.',
          'clue',
        )
      return quiet(
        gameId,
        'Suas cartas estão na mesa',
        'Aguardando as outras pistas ou posições.',
      )
    }
    case 'mind': {
      const s = states.mind
      const scope = `${gameId}:${s.level}`
      if (s.phase !== 'playing')
        return quiet(
          scope,
          s.phase === 'level-result' ? 'Nível concluído' : 'Partida encerrada',
        )
      const me = s.players.find((p) => p.identity === identity)
      if (!me) return watching(scope)
      return me.cardsRemaining
        ? action(
            scope,
            'Você já pode jogar',
            'Jogue quando achar que tem a menor carta.',
            'level',
          )
        : quiet(
            scope,
            'Você já jogou suas cartas',
            'Aguarde quem ainda tem cartas.',
          )
    }
  }
}

export type HeardGameCues = Map<GameKind, { scope: string; cues: Set<string> }>

// Keep the current step across game views and reconnects. Each distinct cue is played once per scope.
export function takeGameCue(
  heard: HeardGameCues,
  kind: GameKind,
  scope: string,
  cue?: string,
) {
  let entry = heard.get(kind)
  if (entry?.scope !== scope) {
    entry = { scope, cues: new Set() }
    heard.set(kind, entry)
  }
  if (!cue || entry.cues.has(cue)) return false
  entry.cues.add(cue)
  return true
}
