import type { MessageStep } from '../messages/message_step.ts'
import { deleteMessageAsBot } from '../../shared/delete_message_as_bot.ts'

const NOTICE_LIFETIME_MS = 7_000

/** Dans un salon « sans texte », supprime les messages sans pièce jointe et prévient l'auteur. */
export const notextMessageStep: MessageStep = {
	name: 'notext',
	run: async (message, context) => {
		const { NOTEXT_MANAGER_CHANNELS_IDS } = context.config.current.guild.managers
		if (
			!NOTEXT_MANAGER_CHANNELS_IDS.includes(message.channelId) ||
			message.attachments.size > 0
		) {
			return 'continue'
		}
		const notice = await message.channel.send(
			`<@${message.author.id}>, tu dois mettre une image / vidéo 😕`,
		)
		await deleteMessageAsBot(message, context.caches)
		setTimeout(() => {
			deleteMessageAsBot(notice, context.caches).catch((error: unknown) => {
				context.logger.warn(
					{ error, messageId: notice.id },
					"Suppression de l'avertissement impossible",
				)
			})
		}, NOTICE_LIFETIME_MS).unref()
		return 'stop'
	},
}
