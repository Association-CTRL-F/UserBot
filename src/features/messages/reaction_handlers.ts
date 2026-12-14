import { autoThreadReactionHandler } from '../channels/auto_thread_reaction_handler.ts'
import type { ReactionHandler } from './reaction_handler.ts'

/** Handlers de réactions, exécutés dans l'ordre. Phase 4 : ajouter ici le signalement 🚨. */
export const reactionHandlers: readonly ReactionHandler[] = [autoThreadReactionHandler]
