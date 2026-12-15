import { ChannelFlags, DiscordAPIError, PermissionFlagsBits, RESTJSONErrorCodes } from 'discord.js'
import type { Guild, GuildBasedChannel, GuildMember, PermissionsString } from 'discord.js'
import type { ChannelAccess } from './channel_access.ts'

async function findChannel(
	guild: Guild,
	channelId: string,
): Promise<GuildBasedChannel | 'hidden' | null> {
	const cached = guild.channels.cache.get(channelId)
	if (cached !== undefined) {
		return cached
	}
	try {
		return await guild.channels.fetch(channelId)
	} catch (error) {
		// Discord répond « Missing Access » pour un salon qui existe mais que le bot ne voit pas.
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.MissingAccess) {
			return 'hidden'
		}
		return null
	}
}

/**
 * Accès réel du bot à un salon. Depuis le 16 novembre 2026, Discord envoie les salons que le bot
 * ne voit pas sous le nom `___hidden___` avec le drapeau `ChannelObfuscated`.
 */
export async function readChannelAccess(
	guild: Guild,
	me: GuildMember,
	channelId: string,
	required: readonly PermissionsString[],
): Promise<ChannelAccess> {
	const channel = await findChannel(guild, channelId)
	if (channel === null) {
		return { kind: 'missing' }
	}
	if (channel === 'hidden' || channel.flags.has(ChannelFlags.ChannelObfuscated)) {
		return { kind: 'hidden' }
	}
	const permissions = channel.permissionsFor(me)
	if (!permissions.has(PermissionFlagsBits.ViewChannel)) {
		return { kind: 'hidden' }
	}
	return {
		kind: 'visible',
		missingPermissions: required.filter((permission) => !permissions.has(permission)),
	}
}
