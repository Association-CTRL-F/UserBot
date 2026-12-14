import type { MessageReaction, User } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'

/**
 * Traitement d'une réaction ajoutée sur un message du serveur. La réaction, son message (hors
 * suppression) et l'utilisateur sont déjà récupérés ; l'utilisateur n'est jamais un bot.
 */
export type ReactionHandler = {
	readonly name: string
	readonly matches: (reaction: MessageReaction, user: User, context: AppContext) => boolean
	readonly run: (reaction: MessageReaction, user: User, context: AppContext) => Promise<void>
}
