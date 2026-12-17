import type { GameKind } from '../../games/gameParticipation'

// Four columns in the original sheet. Keep these coordinates independent of catalog sorting.
const positions: Record<GameKind, number> = {
  odin: 0,
  gartic: 1,
  impostor: 2,
  codenames: 3,
  coup: 4,
  poker: 5,
  kiwi: 6,
  truco: 7,
  ito: 8,
  mind: 9,
  sintonia: 10,
  viracor: 11,
}

export function GameCover({ kind }: { kind: GameKind }) {
  const tile = positions[kind]
  return (
    <span
      aria-hidden="true"
      className="game-cover"
      style={{ backgroundPosition: `${((tile % 4) * 100) / 3}% ${Math.floor(tile / 4) * 50}%` }}
    />
  )
}
