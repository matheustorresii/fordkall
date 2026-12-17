import { useState } from 'react'
import { GAME_LIMITS, type GameKind } from '../../games/gameParticipation'
import { Icon } from '../ui/Icon'
import { GameCover } from './GameCover'
import './RoomGamesHub.css'

interface RoomGamesHubProps {
  viracorActive?: boolean
  viracorPlayers?: number
  onSelectViracor?: () => void
  sintoniaActive?: boolean
  sintoniaPlayers?: number
  onSelectSintonia?: () => void
  odinActive?: boolean
  odinPlayers?: number
  onSelectOdin?: () => void
  itoActive: boolean
  itoPlayers: number
  kiwiActive: boolean
  kiwiPlayers: number
  trucoActive: boolean
  trucoPlayers: number
  mindActive: boolean
  mindPlayers: number
  pokerActive: boolean
  pokerPlayers: number
  coupActive: boolean
  coupPlayers: number
  codenamesActive: boolean
  codenamesPlayers: number
  garticActive?: boolean
  garticPlayers?: number
  impostorActive?: boolean
  impostorPlayers?: number
  onSelectGartic?: () => void
  onSelectImpostor?: () => void
  onSelectIto: () => void
  onSelectKiwi: () => void
  onSelectTruco: () => void
  onSelectMind: () => void
  onSelectPoker: () => void
  onSelectCoup: () => void
  onSelectCodenames: () => void
  onExit: () => void
}

const categories = {
  all: 'Todos',
  large: 'Até 15 pessoas',
  cards: 'Cartas',
  votes: 'Votação',
  cooperative: 'Cooperativos',
  words: 'Palavras',
  creative: 'Desenho',
}
type Category = keyof typeof categories
interface CatalogEntry {
  id: GameKind
  category: Exclude<Category, 'all'>
  description: string
  open?: () => void
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export const RoomGamesHub = (props: RoomGamesHubProps) => {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('all')
  const catalog: CatalogEntry[] = [
    {
      id: 'viracor',
      category: 'cards',
      description: 'Combine cores e símbolos, vire o sentido e fique sem cartas.',
      open: props.onSelectViracor,
    },
    {
      id: 'sintonia',
      category: 'votes',
      description: 'Todo mundo vota ao mesmo tempo. Acerte a escolha da maioria.',
      open: props.onSelectSintonia,
    },
    {
      id: 'odin',
      category: 'cards',
      description: 'Combine cartas de um clã ou número e esvazie a mão.',
      open: props.onSelectOdin,
    },
    {
      id: 'gartic',
      category: 'creative',
      description: 'Desenho, palpites, equipes e telefone sem fio.',
      open: props.onSelectGartic,
    },
    {
      id: 'impostor',
      category: 'words',
      description: 'Descubram quem está disfarçando pelas pistas.',
      open: props.onSelectImpostor,
    },
    {
      id: 'codenames',
      category: 'words',
      description: 'Duas equipes, palavras e uma chave secreta.',
      open: props.onSelectCodenames,
    },
    {
      id: 'coup',
      category: 'cards',
      description: 'Use suas influências e blefe para tomar o poder.',
      open: props.onSelectCoup,
    },
    {
      id: 'poker',
      category: 'cards',
      description: 'Texas Hold’em com fichas fictícias.',
      open: props.onSelectPoker,
    },
    {
      id: 'kiwi',
      category: 'cards',
      description: 'Compre cartas e escape dos kiwis explosivos.',
      open: props.onSelectKiwi,
    },
    {
      id: 'truco',
      category: 'cards',
      description: 'Duas duplas disputam um jogo de 12 pontos.',
      open: props.onSelectTruco,
    },
    {
      id: 'ito',
      category: 'cooperative',
      description: 'Ordenem as pistas sem contar os números.',
      open: props.onSelectIto,
    },
    {
      id: 'mind',
      category: 'cooperative',
      description: 'Joguem em ordem, no mesmo ritmo e em silêncio.',
      open: props.onSelectMind,
    },
  ]
  const games = catalog.filter((game) => game.open)
  const term = normalize(query.trim())
  const filtered = games.filter(
    (game) =>
      (category === 'all' ||
        category === game.category ||
        (category === 'large' && GAME_LIMITS[game.id].max >= 15)) &&
      normalize(
        `${GAME_LIMITS[game.id].name} ${categories[game.category]} ${game.description} ${GAME_LIMITS[game.id].max} pessoas`,
      ).includes(term),
  )
  return (
    <section aria-label="Central de jogos da sala" className="room-games-hub">
      <header className="room-games-hub__topbar">
        <button onClick={props.onExit} type="button">
          <Icon name="chevron" /> Voltar para a call
        </button>
      </header>
      <div className="room-games-hub__content">
        <div className="room-games-hub__heading">
          <h1>O que vamos jogar?</h1>
          <label>
            <Icon name="search" />
            <input
              aria-label="Buscar jogo"
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar jogo"
              type="search"
              value={query}
            />
          </label>
        </div>
        {games
          .filter(({ id }) => props[`${id}Active`])
          .map(({ id, open }) => (
            <button className="room-games-hub__resume" key={id} onClick={open} type="button">
              <GameCover kind={id} />
              <span>
                <strong>{GAME_LIMITS[id].name}</strong>
                <small>{props[`${id}Players`] ?? 0} na mesa</small>
              </span>
              Retomar <Icon name="chevron" />
            </button>
          ))}
        <nav aria-label="Filtrar jogos" className="room-games-hub__filters">
          {(Object.keys(categories) as Category[]).map((id) => (
            <button
              aria-pressed={category === id}
              key={id}
              onClick={() => setCategory(id)}
              type="button"
            >
              {categories[id]}
            </button>
          ))}
        </nav>
        <div aria-label="Jogos disponíveis" className="room-games-hub__grid">
          {filtered.map(({ id, description, open }) => {
            const { name, min, max } = GAME_LIMITS[id]
            return (
              <button
                className="game-catalog-card"
                key={id}
                onClick={open}
                title={description}
                type="button"
              >
                <GameCover kind={id} />
                <strong>{name}</strong>
                <small>
                  <Icon name="users" />
                  {min === max ? min : `${min}–${max}`} pessoas
                </small>
              </button>
            )
          })}
          {!filtered.length && (
            <div className="room-games-hub__empty" role="status">
              <Icon name="search" />
              <strong>Nenhum jogo encontrado</strong>
              <button
                onClick={() => {
                  setQuery('')
                  setCategory('all')
                }}
                type="button"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
