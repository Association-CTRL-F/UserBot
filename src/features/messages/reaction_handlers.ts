import { autoThreadReactionHandler } from '../channels/auto_thread_reaction_handler.ts'
import { joinBanReactionHandler } from '../join_ban/join_ban_reaction_handler.ts'
import { reportReactionHandler } from '../reports/report_reaction_handler.ts'
import type { ReactionHandler } from './reaction_handler.ts'

/** Handlers de réactions, exécutés dans l'ordre. */
export const reactionHandlers: readonly ReactionHandler[] = [
	reportReactionHandler,
	joinBanReactionHandler,
	autoThreadReactionHandler,
]
