import { useEffect, useState, type FormEvent } from 'react'
import {
  defaultImpostorSettings,
  majority,
  type ImpostorSettings,
  type ImpostorState,
} from '../../games/partyGames'
import { WORD_PAIRS } from '../../games/impostorWords'
import type { PartyGameController } from '../../hooks/useRoomPartyGame'
import type { ParticipantMedia } from '../../types'
import { GameCover } from './GameCover'
import { GameError, GameHud, GameModal, GameRoster } from './GameTable'
import { useGameParticipationUi } from './GameParticipationContext'
import { ProfileAvatar } from '../ui/ProfileAvatar'
import { Icon } from '../ui/Icon'
import './PartyGames.css'

function ImpostorSetup({
  settings,
  onChange,
  onStart,
  blocked,
  count,
  busy,
}: {
  settings: ImpostorSettings
  onChange: (settings: ImpostorSettings) => void
  onStart: (event: FormEvent<HTMLFormElement>) => void
  blocked: string
  count: number
  busy: boolean
}) {
  return (
    <form className="party-setup impostor-setup" onSubmit={onStart}>
      <div className="party-setup__row">
        <label>
          Modo
          <select
            aria-label="Modo"
            value={settings.mode}
            onChange={(event) =>
              onChange({
                ...settings,
                mode: event.target.value as ImpostorSettings['mode'],
              })
            }
          >
            <option value="related">Palavras parecidas</option>
            <option value="impostor">Impostor sem palavra</option>
          </select>
        </label>
        <label>
          Tema
          <select
            aria-label="Tema"
            disabled={Boolean(settings.customPairs.trim())}
            value={settings.theme}
            onChange={(event) =>
              onChange({ ...settings, theme: event.target.value })
            }
          >
            {Object.keys(WORD_PAIRS).map((theme) => (
              <option key={theme}>{theme}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Pares de palavras (opcional)
        <textarea
          aria-label="Pares de palavras"
          placeholder={'Homem de Ferro | Homem-Aranha\nPraia | Piscina'}
          value={settings.customPairs}
          onChange={(event) =>
            onChange({ ...settings, customPairs: event.target.value })
          }
          maxLength={2000}
        />
        <small>
          Um par por linha, separado por |. Se deixar vazio, vale o tema.
        </small>
      </label>
      {blocked && <p role="status">{blocked}</p>}
      <button
        className="game-action game-action--primary"
        disabled={Boolean(blocked) || busy}
        type="submit"
      >
        {busy ? 'Distribuindo…' : `Distribuir palavras · ${count} pessoas`}
      </button>
    </form>
  )
}

export const ImpostorStage = ({
  game,
  participants,
  onExit,
  onOpenGameHub,
}: {
  game: PartyGameController
  participants: ParticipantMedia[]
  onExit: () => void
  onOpenGameHub: () => void
}) => {
  const s = game.state as ImpostorState
  const participation = useGameParticipationUi()
  const [settings, setSettings] = useState(defaultImpostorSettings),
    [shownGame, setShownGame] = useState(''),
    [pending, setPending] = useState<{
      gameId: string
      phase: ImpostorState['phase']
    } | null>(null),
    [confirm, setConfirm] = useState<{ gameId: string; target: string } | null>(
      null,
    ),
    [modal, setModal] = useState<{
      gameId: string
      kind: 'setup' | 'end' | 'finish-vote'
    } | null>(null)
  const managing = participation?.canStart ?? game.isController
  const busy =
    pending?.gameId === s.gameId && pending.phase === s.phase && !game.error
  const blocked =
    game.participantCount < 3 || game.participantCount > 12
      ? 'O Impostor aceita de 3 a 12 pessoas.'
      : !managing
        ? 'Aguardando quem organiza a mesa.'
        : game.recovery.paused()
          ? 'Aguardando a mesa reconectar.'
          : ''
  const shown = shownGame === s.gameId
  const openModal = modal?.gameId === s.gameId ? modal.kind : null
  const voteTarget =
    confirm?.gameId === s.gameId &&
    s.phase === 'vote' &&
    s.players.find((p) => p.identity === confirm.target)
  const player =
      s.players.some((p) => p.identity === game.identity) &&
      (participation?.participating ?? true),
    requested = s.requests.includes(game.identity)
  useEffect(() => {
    if (!pending) return
    const timer = window.setTimeout(() => setPending(null), 5_000)
    return () => window.clearTimeout(timer)
  }, [pending])
  const ask = (kind: NonNullable<typeof modal>['kind']) => {
    game.clearError()
    setModal({ gameId: s.gameId, kind })
  }
  const submit = (command: () => boolean) => {
    if (!busy && command()) setPending({ gameId: s.gameId, phase: s.phase })
  }
  const openSetup = () => {
    setSettings((previous) => ({
      ...previous,
      mode: s.mode,
      theme: Object.hasOwn(WORD_PAIRS, s.theme) ? s.theme : previous.theme,
      customPairs: s.theme === 'Personalizado' ? previous.customPairs : '',
    }))
    ask('setup')
  }
  const setup = (
    <ImpostorSetup
      blocked={blocked}
      busy={busy}
      count={game.participantCount}
      onChange={setSettings}
      onStart={(event) => {
        event.preventDefault()
        if (!blocked) submit(() => game.start(settings))
      }}
      settings={settings}
    />
  )
  return (
    <section className="party-stage impostor-stage" key={s.gameId || 'lobby'}>
      <GameHud
        title="Impostor"
        subtitle={s.theme || 'Uma palavra. Uma pessoa fora do contexto.'}
        onExit={onExit}
        onOpenGameHub={onOpenGameHub}
        onEnd={s.gameId && managing ? () => ask('end') : undefined}
      />
      <GameError error={game.error} onClose={game.clearError} />
      {!s.gameId ? (
        <div className="party-lobby">
          <GameCover kind="impostor" />
          <span className="party-eyebrow">DESCUBRA QUEM NÃO SABE</span>
          <h1>
            Tem alguém
            <br />
            fora do contexto.
          </h1>
          <p>
            Deem pistas pela call. Todo mundo recebe uma palavra — menos uma
            pessoa.
          </p>
          <GameRoster participants={participants} />
          {setup}
        </div>
      ) : (
        <>
          <div className="impostor-heading">
            <span className="party-eyebrow">
              {s.phase === 'talk'
                ? 'RODADA DE PISTAS'
                : s.phase === 'vote'
                  ? 'HORA DA VERDADE'
                  : 'PALAVRAS REVELADAS'}
            </span>
            <h1>
              {s.phase === 'talk'
                ? 'Disfarça. E presta atenção.'
                : s.phase === 'vote'
                  ? 'Quem é o impostor?'
                  : s.result?.caught
                    ? 'Impostor encontrado.'
                    : s.result?.accused.length === 1
                      ? 'O impostor escapou.'
                      : 'A votação empatou.'}
            </h1>
            <p>
              {s.phase === 'talk'
                ? 'Conversem pela call. Quando a maioria estiver pronta, começa a votação.'
                : s.phase === 'vote'
                  ? 'O seu voto é secreto até todo mundo votar. Você pode alterá-lo.'
                  : s.result?.reason ||
                    'Todo mundo de volta ao mesmo contexto.'}
            </p>
          </div>
          <div className="impostor-arena">
            <div className="impostor-orbit" aria-hidden="true" />
            <div className="impostor-role-area">
              {s.phase !== 'result' ? (
                player ? (
                  <button
                    type="button"
                    className={`impostor-word ${shown ? 'is-revealed' : ''}`}
                    key={s.gameId}
                    onClick={() => setShownGame(shown ? '' : s.gameId)}
                  >
                    <span>{shown ? 'SUA PALAVRA' : 'SÓ VOCÊ PODE VER'}</span>
                    <strong>
                      {shown
                        ? game.secret.word || 'Recebendo…'
                        : 'Toque para revelar'}
                    </strong>
                    <small>
                      <Icon name={shown ? 'eyeOff' : 'eye'} />
                      {shown
                        ? 'Toque para esconder'
                        : 'Não mostre sua tela para a sala'}
                    </small>
                  </button>
                ) : (
                  <div className="impostor-word">
                    <span>ESPECTADOR</span>
                    <strong>Descubra com a galera.</strong>
                    <small>Você não recebeu uma palavra nesta rodada.</small>
                  </div>
                )
              ) : (
                <div className="impostor-result">
                  <span>A palavra da sala</span>
                  <strong>{s.result?.word}</strong>
                  <span>Palavra do impostor</span>
                  <b>
                    {s.mode === 'impostor' ? 'IMPOSTOR' : s.result?.otherWord}
                  </b>
                  <p>
                    {s.players.find((p) => p.identity === s.result?.impostor)
                      ?.name || 'Quem saiu'}{' '}
                    era o impostor.
                  </p>
                </div>
              )}
            </div>
            <div className="impostor-players">
              {s.players.map((p, i) => {
                const media = participants.find((x) => x.id === p.identity),
                  voted = s.voted.includes(p.identity)
                return (
                  <button
                    key={p.identity}
                    type="button"
                    className={`impostor-seat ${s.result?.impostor === p.identity ? 'is-impostor' : ''} ${s.result?.accused.includes(p.identity) ? 'is-accused' : ''}`}
                    style={
                      {
                        '--party-seat': i,
                        '--party-count': s.players.length,
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      if (s.phase === 'vote' && player)
                        setConfirm({ gameId: s.gameId, target: p.identity })
                    }}
                    disabled={s.phase !== 'vote' || !player}
                    aria-label={`Votar em ${p.name}`}
                  >
                    <ProfileAvatar
                      avatarDataUrl={media?.avatarDataUrl}
                      appearance={media?.appearance}
                      name={p.name}
                    />
                    <strong>{p.name}</strong>
                    <small>
                      {s.phase === 'result'
                        ? `${s.result?.counts[p.identity] || 0} votos`
                        : s.phase === 'vote'
                          ? voted
                            ? 'Votou'
                            : 'Pensando…'
                          : s.requests.includes(p.identity)
                            ? 'Quer votar'
                            : 'Dando pistas'}
                    </small>
                  </button>
                )
              })}
            </div>
          </div>
          {s.phase === 'talk' && player && (
            <div className="impostor-vote-cta">
              <button
                type="button"
                className={`game-action ${requested ? 'game-action--primary' : ''}`}
                aria-pressed={requested}
                onClick={() => game.move({ type: 'request-vote' })}
              >
                <Icon name="users" />
                {requested ? 'Aguardando a maioria' : 'Quero votar'}
                <b>
                  {s.requests.length}/{majority(s.players.length)}
                </b>
              </button>
              <small>Maioria absoluta: metade da sala + 1.</small>
            </div>
          )}
          {s.phase === 'vote' && (
            <div className="impostor-vote-cta">
              <p>
                {s.voted.length} de {s.players.length} já votaram · clique em
                uma pessoa
              </p>
            </div>
          )}
          {managing && (s.phase === 'result' || (s.phase === 'vote' && s.voted.length > 0)) && (
            <div
              aria-label="Controles da rodada"
              className="impostor-round-controls"
            >
              {s.phase === 'result' && (
                <button
                  className="game-action game-action--primary"
                  onClick={openSetup}
                  type="button"
                >
                  Nova rodada
                </button>
              )}
              {s.phase === 'vote' && s.voted.length > 0 && (
                <button
                  className="game-action game-action--primary"
                  onClick={() => ask('finish-vote')}
                  type="button"
                >
                  Encerrar votação
                </button>
              )}
            </div>
          )}
        </>
      )}
      {voteTarget && player && (
        <GameModal
          title={`Votar em ${voteTarget.name}?`}
          detail="O resultado mostra a contagem de votos."
          onClose={() => setConfirm(null)}
        >
          <button
            className="game-action game-action--primary"
            onClick={() => {
              if (game.move({ type: 'vote', target: voteTarget.identity }))
                setConfirm(null)
            }}
            type="button"
          >
            Confirmar voto
          </button>
        </GameModal>
      )}
      {managing && openModal === 'setup' && s.phase === 'result' && (
        <GameModal
          className="impostor-modal"
          title="Configurar nova rodada"
          onClose={() => setModal(null)}
        >
          {setup}
          {game.error && (
            <p className="impostor-modal__error" role="alert">
              {game.error}
            </p>
          )}
        </GameModal>
      )}
      {managing &&
        (openModal === 'end' ||
          (openModal === 'finish-vote' && s.phase === 'vote')) && (
          <GameModal
            className="impostor-modal"
            detail={
              openModal === 'end'
                ? 'A mesa volta à configuração para todo mundo.'
                : `${s.voted.length} de ${s.players.length} pessoas votaram. O resultado vai contar só os votos que chegaram.`
            }
            onClose={() => setModal(null)}
            title={
              openModal === 'end'
                ? 'Encerrar a partida?'
                : 'Encerrar a votação?'
            }
          >
            {game.error && (
              <p className="impostor-modal__error" role="alert">
                {game.error}
              </p>
            )}
            <div className="game-modal__actions">
              <button
                className="game-action"
                onClick={() => setModal(null)}
                type="button"
              >
                Voltar
              </button>
              <button
                className={`game-action ${openModal === 'end' ? 'game-action--danger' : 'game-action--primary'}`}
                disabled={busy}
                onClick={() =>
                  submit(openModal === 'end' ? game.reset : game.finishVote)
                }
                type="button"
              >
                {busy
                  ? 'Aguarde…'
                  : openModal === 'end'
                    ? 'Encerrar partida'
                    : 'Apurar votos'}
              </button>
            </div>
          </GameModal>
        )}
    </section>
  )
}
