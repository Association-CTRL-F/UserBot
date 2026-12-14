import { autoThreadReactionHandler } from '../channels/auto_thread_reaction_handler.ts'
import { reportReactionHandler } from '../reports/report_reaction_handler.ts'
import type { ReactionHandler } from './reaction_handler.ts'

/** Handlers de réactions, exécutés dans l'ordre. Phase 6 : ajouter le ban par réaction à l'arrivée. */
export const reactionHandlers: readonly ReactionHandler[] = [
	reportReactionHandler,
	autoThreadReactionHandler,
]
