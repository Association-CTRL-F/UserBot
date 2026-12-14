import type { Guild, MessageCreateOptions } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'

/** Publie dans le salon des logs de bannissement. Renvoie `false` si le salon est absent ou l'envoi échoue. */
export async function postToBansLogChannel(
	context: AppContext,
	guild: Guild,
	message: MessageCreateOptions,
): Promise<boolean> {
	const channelId = context.config.current.guild.channels.LOGS_BANS_CHANNEL_ID
	const channel = channelId === null ? undefined : guild.channels.cache.get(channelId)
	if (!channel?.isTextBased()) {
		return false
	}
	try {
		await channel.send(message)
		return true
	} catch (error) {
		context.logger.warn({ error, channelId }, 'Publication du log de bannissement impossible')
		return false
	}
}
