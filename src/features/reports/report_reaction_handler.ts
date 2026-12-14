import type { ReactionHandler } from '../messages/reaction_handler.ts'
import { reportMessage } from './report_message.ts'

const REPORT_EMOJI = '🚨'

/**
 * Un clic sur 🚨 signale le message (même service que le menu « signaler »). La réaction de
 * l'utilisateur est toujours retirée pour ne pas révéler les signalements. Signaler son propre
 * message est toléré, comme avant.
 */
export const reportReactionHandler: ReactionHandler = {
	name: 'report',
	matches: (reaction) => reaction.emoji.name === REPORT_EMOJI,
	run: async (reaction, user, context) => {
		const message = reaction.message
		try {
			if (!message.partial && message.inGuild() && !message.author.bot) {
				await reportMessage({ message, reporter: user, source: 'reaction' }, context)
			}
		} finally {
			await reaction.users.remove(user.id)
		}
	},
}
