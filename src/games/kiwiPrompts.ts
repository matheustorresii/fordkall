import type { KiwiPrompt } from '../hooks/useRoomExplodingKiwi'

export function kiwiPromptOwner(prompt: KiwiPrompt) {
  if (prompt.kind === 'favor') return prompt.targetIdentity
  if (prompt.kind === 'give') return prompt.queue[0]
  return prompt.actorIdentity
}
