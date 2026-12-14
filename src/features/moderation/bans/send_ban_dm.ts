import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { EmbedBuilder, GuildMember, Message } from 'discord.js'
import type { Logger } from '../../../core/logger/logger.ts'

export type BanDmStatus = 'not_requested' | 'sent' | 'member_not_found' | 'blocked' | 'failed'

export type BanDmResult = {
	readonly status: BanDmStatus
	/** Message envoyé, à supprimer si le bannissement échoue ensuite. */
	readonly message: Message | null
}

/** Envoie le message privé annonçant le bannissement ; un échec d'envoi n'empêche jamais le ban. */
export async function sendBanDm(
	member: GuildMember | null,
	embed: EmbedBuilder | null,
	logger: Logger,
): Promise<BanDmResult> {
	if (embed === null) {
		return { status: 'not_requested', message: null }
	}
	if (member === null) {
		return { status: 'member_not_found', message: null }
	}
	try {
		return { status: 'sent', message: await member.send({ embeds: [embed] }) }
	} catch (error) {
		if (
			error instanceof DiscordAPIError &&
			error.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser
		) {
			return { status: 'blocked', message: null }
		}
		logger.warn(
			{ error, userId: member.id },
			'Envoi du message privé de bannissement impossible',
		)
		return { status: 'failed', message: null }
	}
}
