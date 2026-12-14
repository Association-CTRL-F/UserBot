import type { MessageStep } from '../messages/message_step.ts'

/** Réactions déposées sous chaque message d'un salon à fils automatiques (💬 ouvre le fil). */
const THREAD_REACTIONS = ['⬆️', '⬇️', '💬'] as const

/** Ajoute les réactions de vote et d'ouverture de fil sous les messages des salons à fils. */
export const autoThreadMessageStep: MessageStep = {
	name: 'autoThread',
	run: async (message, context) => {
		if (
			!context.config.current.guild.managers.THREADS_MANAGER_CHANNELS_IDS.includes(
				message.channelId,
			)
		) {
			return 'continue'
		}
		// Séquentiel : l'ordre d'affichage des réactions suit l'ordre d'ajout.
		for (const emoji of THREAD_REACTIONS) {
			try {
				await message.react(emoji)
			} catch (error) {
				context.logger.debug({ error, emoji, messageId: message.id }, 'Réaction impossible')
			}
		}
		return 'continue'
	},
}
