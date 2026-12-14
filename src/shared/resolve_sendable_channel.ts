import type { Guild, SendableChannels } from 'discord.js'

/** Salon du serveur configuré par son identifiant, s'il existe et que le bot peut y écrire. */
export function resolveSendableChannel(
	guild: Guild,
	channelId: string | null,
): SendableChannels | null {
	if (channelId === null) {
		return null
	}
	const channel = guild.channels.cache.get(channelId)
	return channel?.isSendable() === true ? channel : null
}
