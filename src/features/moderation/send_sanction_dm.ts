import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { EmbedBuilder, User } from 'discord.js'
import type { Logger } from '../../core/logger/logger.ts'

export type SanctionDmStatus = 'sent' | 'blocked' | 'failed'

/** Envoie un message privé de sanction ; un échec d'envoi n'annule jamais la sanction. */
export async function sendSanctionDm(
	user: User,
	embed: EmbedBuilder,
	logger: Logger,
): Promise<SanctionDmStatus> {
	try {
		await user.send({ embeds: [embed] })
		return 'sent'
	} catch (error) {
		if (
			error instanceof DiscordAPIError &&
			error.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser
		) {
			return 'blocked'
		}
		logger.warn({ error, userId: user.id }, 'Envoi du message privé de sanction impossible')
		return 'failed'
	}
}
