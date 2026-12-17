import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ParticipantMedia } from '../../types'
import { GAME_LIMITS } from '../../games/gameParticipation'
import {
  canPlay,
  cardLabel,
  colors,
  colorNames,
  MAX_TURNS,
  TURN_MS,
  type Card,
} from '../../games/viracor'
import { ROUNDS, REVEAL_MS, VOTE_MS, type Choice } from '../../games/sintonia'
import type { useRoomViracor, useRoomSintonia } from '../../hooks/useRoomLargeGame'
import { GameCamera } from './GameCamera'
import { GameCover } from './GameCover'
import { useGameAccess } from './GameParticipationContext'
import { GameError, GameHud, GameLobby, GameModal } from './GameTable'
import './LargeGameStage.css'

type Kind = 'viracor' | 'sintonia'
type TableProps<G> = {
  game: G
  participants: ParticipantMedia[]
  onOpenGameHub: () => void
  onExit: () => void
}
type Player = { identity: string; name: string; away: boolean }
const details = {
  viracor: {
    category: 'Cartas',
    intro:
      'Combine a cor, o número ou a ação. Corte a vez de quem está na frente e seja o primeiro a ficar sem cartas.',
    note: '7 cartas por pessoa · 20 segundos por vez',
    rules: [
      'Cada pessoa recebe 7 cartas. Na sua vez, jogue uma que combine com a cor ou o valor da mesa. Duas ações iguais também combinam.',
      'Comprar passa a vez, mesmo se você puder jogar. Quando o tempo acaba, a compra é automática. Os descartes voltam ao monte quando ele acaba. Se não houver cartas, a vez passa.',
      'Pular tira a vez da próxima pessoa. +2 faz essa pessoa comprar duas e perder a vez, sem acumular. Inverter troca o sentido e, em dupla, devolve a vez a você.',
      'Bis dá outra jogada. O coringa vale sobre qualquer carta e permite escolher a próxima cor.',
      'Vence quem zerar a mão ou ficar sozinho. Se a partida chegar a ' +
        MAX_TURNS +
        ' turnos, vence quem tiver menos cartas. Se o menor total se repetir, há empate.',
    ],
  },
  sintonia: {
    category: 'Votação',
    intro:
      'Duas opções. Qual delas a turma vai escolher? Vote em segredo e marque pontos com a maioria.',
    note: '7 perguntas · Todos votam ao mesmo tempo',
    rules: [
      'A cada pergunta, escolha uma das duas opções em até 18 segundos. O voto é secreto e não pode ser trocado.',
      'Quando todos votam ou o tempo acaba, a turma vê o resultado por 5 segundos. Quem escolheu a opção mais votada ganha 1 ponto.',
      'Em caso de empate, cada pessoa que votou ganha 1 ponto. Quem não votou fica sem pontuar.',
      'Depois das 7 perguntas, vence quem somar mais pontos. Pode haver mais de um vencedor. Com menos de três pessoas, a partida termina sem vencedor.',
    ],
  },
}

function Table({
  kind,
  game,
  participants,
  onOpenGameHub,
  onExit,
  subtitle,
  children,
}: TableProps<ReturnType<typeof useRoomViracor> | ReturnType<typeof useRoomSintonia>> & {
  kind: Kind
  subtitle: string
  children: ReactNode
}) {
  const [modal, setModal] = useState<'rules' | 'end' | null>(null)
  const { canManage, canStart } = useGameAccess()
  const { name, min, max } = GAME_LIMITS[kind]
  const info = details[kind]
  const lobbying = !game.state.gameId
  const close = () => setModal(null)
  useEffect(() => {
    setModal(null)
  }, [game.state.gameId])
  return (
    <section className={'game-match large-stage ' + kind + '-stage'} aria-label={'Mesa de ' + name}>
      <GameHud
        title={name}
        subtitle={lobbying ? min + '–' + max + ' pessoas' : subtitle}
        onOpenGameHub={onOpenGameHub}
        onExit={onExit}
        onEnd={!lobbying && canManage ? () => setModal('end') : undefined}
      >
        <button
          type="button"
          className="game-icon-button"
          aria-label={'Como jogar ' + name}
          onClick={() => setModal('rules')}
        >
          ?
        </button>
      </GameHud>
      <GameError error={game.error} onClose={game.clearError} />
      {lobbying ? (
        <GameLobby
          title={name}
          eyebrow={info.category.toUpperCase() + ' · ' + min + '–' + max + ' PESSOAS'}
          description={info.intro}
          art={<GameCover kind={kind} />}
          participants={participants}
          disabled={!canStart}
          onStart={game.start}
          onRules={() => setModal('rules')}
          note={info.note}
        />
      ) : (
        children
      )}
      {modal && (
        <GameModal
          title={modal === 'rules' ? 'Como jogar ' + name : 'Encerrar ' + name + '?'}
          onClose={close}
        >
          {modal === 'rules' ? (
            <ol className="large-rules">
              {info.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
          ) : (
            <p>A mesa volta à preparação para todos. A call continua.</p>
          )}
          <div className="game-modal__actions">
            <button type="button" className="game-action" onClick={close}>
              {modal === 'end' ? 'Cancelar' : 'Entendi'}
            </button>
            {modal === 'end' && (
              <button
                type="button"
                className="game-action game-action--primary"
                onClick={() => {
                  close()
                  game.reset()
                }}
              >
                Encerrar
              </button>
            )}
          </div>
        </GameModal>
      )}
    </section>
  )
}

function Countdown({ until, duration }: { until: number; duration: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    setNow(Date.now())
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [until])
  const left = Math.max(0, until - now)
  return (
    <div className="large-clock" data-urgent={left <= 5000}>
      <progress value={left} max={duration} aria-label="Tempo restante" />
      <b>{Math.ceil(left / 1000)}s</b>
    </div>
  )
}

function Seats<P extends Player>({
  players,
  local,
  current,
  status,
}: {
  players: P[]
  local: string
  current?: string
  status: (p: P) => ReactNode
}) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = list.current
    const item = row?.querySelector<HTMLElement>('[data-current="true"]')
    if (!row || !item) return
    row.scrollLeft = item.offsetLeft + (item.offsetWidth - row.clientWidth) / 2
  }, [current])
  return (
    <div className="large-seats" ref={list} aria-label="Pessoas na partida">
      {players
        .filter((p) => !p.away)
        .map((p) => (
          <div key={p.identity} data-current={p.identity === current}>
            <GameCamera id={p.identity} name={p.name} />
            <strong title={p.name}>{p.identity === local ? 'Você' : p.name}</strong>
            <small>{status(p)}</small>
          </div>
        ))}
    </div>
  )
}

function Result({
  title,
  detail,
  start,
  reset,
}: {
  title: string
  detail: string
  start: () => void
  reset: () => void
}) {
  const { canManage, canStart, reason } = useGameAccess()
  return (
    <div className="large-result">
      <span>FIM DE JOGO</span>
      <h2>{title}</h2>
      <p>{detail}</p>
      {canManage && (
        <div>
          <button type="button" className="game-action" onClick={reset}>
            Voltar ao lobby
          </button>
          <button
            type="button"
            className="game-action game-action--primary"
            onClick={start}
            disabled={!canStart}
          >
            Jogar de novo
          </button>
        </div>
      )}
      {reason && <small>{reason}</small>}
    </div>
  )
}

const signs = { red: '♥', blue: '◆', yellow: '✸', green: '♣', wild: '✦' }
const icons = { skip: '⊘', reverse: '⇄', draw2: '+2', again: 'BIS', wild: '✦' }
function CardFace({ card }: { card: Card }) {
  const v = card.value
  return (
    <span
      className="vc-card"
      data-color={card.color}
      data-action={typeof v !== 'number' || undefined}
      aria-hidden="true"
    >
      <span>{signs[card.color]}</span>
      <b>{typeof v === 'number' ? v : icons[v]}</b>
      <small>
        {typeof v === 'number' && card.color !== 'wild'
          ? colorNames[card.color]
          : cardLabel(card).split(' · ')[0]}
      </small>
    </span>
  )
}

export function ViracorStage(props: TableProps<ReturnType<typeof useRoomViracor>>) {
  const { game, participants } = props
  const { state: s } = game
  const { participating } = useGameAccess()
  const local = participants.find((p) => p.isLocal)?.id ?? ''
  const me = participating && s.players.find((p) => p.identity === local && !p.away)
  const [pick, setPick] = useState<{ step: string; cardId: string } | null>(null)
  const [sent, setSent] = useState('')
  useEffect(() => {
    if (game.error) setSent('')
  }, [game.error])
  const mine = Boolean(me && s.current === local && s.phase === 'playing' && sent !== s.stepId)
  const hand = me ? game.secret.hand : []
  const ready = Boolean(me && hand.length === me.count)
  const send = (action: Parameters<typeof game.move>[0]) => {
    if (mine && game.move(action)) setSent(s.stepId)
    setPick(null)
  }
  const winner = s.players.find((p) => p.identity === s.winner)
  const current = s.players.find((p) => p.identity === s.current)
  const finished = s.phase === 'finished'
  return (
    <Table {...props} kind="viracor" subtitle={'Turno ' + s.turn + ' de ' + MAX_TURNS}>
      <div className="large-board">
        <Seats
          players={s.players}
          current={s.current}
          local={local}
          status={(p) => p.count + (p.count === 1 ? ' carta' : ' cartas')}
        />
        {finished ? (
          <Result
            title={
              winner ? (winner.identity === local ? 'Você venceu!' : winner.name + ' venceu!') : 'Empate'
            }
            detail={
              (s.reason === 'draw' && s.turn === MAX_TURNS) || s.reason === 'limit'
                ? 'Limite de turnos atingido.'
                : s.lastEvent
            }
            start={game.start}
            reset={game.reset}
          />
        ) : (
          <>
            <div className="vc-field">
              <div className="vc-piles">
                <button
                  className="vc-draw"
                  type="button"
                  disabled={!mine}
                  onClick={() => send({ type: 'draw' })}
                  aria-label="Comprar e passar"
                >
                  <span>+1</span>
                  <strong>Comprar</strong>
                  <small>{s.deckCount} no monte</small>
                </button>
                {s.top && (
                  <div className="vc-discard" aria-label={'Descarte · ' + cardLabel(s.top)}>
                    <CardFace card={s.top} />
                  </div>
                )}
                <div className="vc-current">
                  <strong>{s.current === local ? 'Sua vez' : 'Vez de ' + (current?.name || '…')}</strong>
                  {s.color && (
                    <span data-color={s.color}>
                      {signs[s.color]} {colorNames[s.color]}
                    </span>
                  )}
                  <small>{s.direction === 1 ? '→ Direita' : '← Esquerda'}</small>
                </div>
              </div>
              <Countdown until={s.turnExpiresAt} duration={TURN_MS} />
              <p role="status">{s.lastEvent}</p>
            </div>
            {me ? (
              <div className="vc-hand">
                <strong>
                  {!ready
                    ? 'Sincronizando sua mão…'
                    : mine
                      ? hand.some((card) => canPlay(s, card))
                        ? 'Jogue uma carta ou compre e passe'
                        : 'Sem combinação. Compre para passar.'
                      : 'Sua mão · ' + hand.length}
                </strong>
                <div aria-label="Suas cartas">
                  {hand.map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      aria-label={'Jogar ' + cardLabel(card)}
                      title={cardLabel(card)}
                      disabled={!mine || !ready || !canPlay(s, card)}
                      data-match={canPlay(s, card)}
                      onClick={() =>
                        card.value === 'wild'
                          ? setPick({ step: s.stepId, cardId: card.id })
                          : send({ type: 'play', cardId: card.id })
                      }
                    >
                      <CardFace card={card} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="large-spectator">
                Você está assistindo. A próxima mão começa na nova partida.
              </p>
            )}
            {mine && pick?.step === s.stepId && (
              <GameModal title="Escolha a próxima cor" onClose={() => setPick(null)}>
                <div className="vc-colors">
                  {colors.map((color) => (
                    <button
                      type="button"
                      data-color={color}
                      key={color}
                      onClick={() => send({ type: 'play', cardId: pick.cardId, color })}
                    >
                      {signs[color]} {colorNames[color]}
                    </button>
                  ))}
                </div>
              </GameModal>
            )}
          </>
        )}
      </div>
    </Table>
  )
}

export function SintoniaStage(props: TableProps<ReturnType<typeof useRoomSintonia>>) {
  const { game, participants } = props
  const { state: s, secret } = game
  const { participating } = useGameAccess()
  const local = participants.find((p) => p.isLocal)?.id ?? ''
  const players = s.players.filter((p) => !p.away)
  const playing = participating && players.some((p) => p.identity === local)
  const [sent, setSent] = useState('')
  useEffect(() => {
    if (game.error) setSent('')
  }, [game.error])
  const voted = s.voted.includes(local)
  const canVote = playing && !voted && sent !== s.stepId && s.phase === 'playing'
  const result = s.result
  const count = result ? result.votes[0].length + result.votes[1].length : 0
  const finished = s.phase === 'finished'
  const leading = players.filter((p) => s.winners.includes(p.identity))
  const score = leading[0]?.score || 0
  const submit = (choice: Choice) => {
    if (canVote && game.move({ type: 'vote', choice })) setSent(s.stepId)
  }
  const answer = (id: string) =>
    result?.votes[0].includes(id) ? 'A' : result?.votes[1].includes(id) ? 'B' : '–'
  return (
    <Table {...props} kind="sintonia" subtitle={'Pergunta ' + s.round + ' de ' + ROUNDS}>
      <div className="large-board">
        <Seats
          local={local}
          players={finished ? [...players].sort((a, b) => b.score - a.score) : players}
          status={(p) =>
            (finished
              ? s.winners.includes(p.identity)
                ? '★ '
                : ''
              : result
                ? answer(p.identity) + ' · '
                : s.voted.includes(p.identity)
                  ? '✓ '
                  : '') +
            p.score +
            (p.score === 1 ? ' pt' : ' pts')
          }
        />
        {finished ? (
          <Result
            title={
              s.finishReason === 'not-enough-players'
                ? 'A turma diminuiu'
                : !score
                  ? 'Sem pontuação'
                  : leading.length > 1
                    ? 'Vitória compartilhada!'
                    : leading[0]?.identity === local
                      ? 'Você venceu!'
                      : leading[0]?.name + ' venceu!'
            }
            detail={
              s.finishReason === 'not-enough-players'
                ? 'A partida precisa de pelo menos três pessoas.'
                : score
                  ? leading.map((p) => p.name).join(', ') +
                    ' · ' +
                    score +
                    (score === 1 ? ' ponto' : ' pontos')
                  : 'Ninguém votou nas perguntas.'
            }
            start={game.start}
            reset={game.reset}
          />
        ) : (
          <div className="st-question">
            <span>
              PERGUNTA {s.round} / {ROUNDS}
            </span>
            <h2>{s.question?.prompt}</h2>
            <Countdown until={s.turnExpiresAt} duration={result ? REVEAL_MS : VOTE_MS} />
            <div className="st-options">
              {([0, 1] as const).map((i) => {
                const chosen = result
                  ? result.votes[i].includes(local)
                  : voted && secret.stepId === s.stepId && secret.choice === i
                const point = Boolean(
                  result && count && (result.majority === null || result.majority === i),
                )
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!canVote}
                    data-chosen={chosen}
                    data-point={point}
                    onClick={() => submit(i)}
                    aria-pressed={chosen}
                  >
                    <span>{i === 0 ? 'A' : 'B'}</span>
                    <strong>{s.question?.options[i]}</strong>
                    <small>
                      {result
                        ? result.votes[i].length +
                          (result.votes[i].length === 1 ? ' voto' : ' votos') +
                          (point ? ' · +1 ponto' : '')
                        : chosen
                          ? 'Seu voto ✓'
                          : ''}
                    </small>
                  </button>
                )
              })}
            </div>
            <p role="status">
              {result
                ? !count
                  ? 'Ninguém votou nesta pergunta.'
                  : result.majority === null
                    ? 'Empate! Quem votou ganhou um ponto.'
                    : 'A maioria escolheu ' + (result.majority === 0 ? 'A' : 'B') + '.'
                : (playing
                    ? voted
                      ? 'Voto registrado. '
                      : 'Escolha a opção mais popular. '
                    : 'Você está assistindo. ') +
                  s.voted.length +
                  ' de ' +
                  players.length +
                  ' votaram.'}
            </p>
          </div>
        )}
      </div>
    </Table>
  )
}
