import { createContext, useContext } from 'react'
import type { ParticipantMedia } from '../../types'
import { GAME_LIMITS, type GameKind } from '../../games/gameParticipation'
export interface GameParticipationUi {
  kind: GameKind
  participating: boolean
  count: number
  canStart: boolean
  members: ParticipantMedia[]
  open: () => void
}
export const GameParticipationContext = createContext<GameParticipationUi | null>(null)
export const useGameParticipationUi = () => useContext(GameParticipationContext)

export function useGameAccess() {
  const table = useGameParticipationUi()
  if (!table) return { participating: true, canManage: true, canStart: true, reason: '' }
  const { min, max } = GAME_LIMITS[table.kind]
  const { count, participating, canStart: canManage } = table
  const missing = min - count
  const reason = !participating
    ? 'Você está só assistindo.'
    : !canManage
      ? 'Aguardando quem organiza a mesa.'
      : missing > 0
        ? missing === 1
          ? 'Falta uma pessoa para jogar.'
          : `Faltam ${missing} pessoas para jogar.`
        : count > max
          ? `Escolha até ${max} pessoas para jogar.`
          : ''
  return { participating, canManage, canStart: !reason, reason }
}
