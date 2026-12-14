import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Guild, GuildBan } from 'discord.js'

/** Bannissement actif d'un utilisateur, ou `null` s'il n'est pas banni. */
export async function fetchBan(guild: Guild, userId: string): Promise<GuildBan | null> {
	try {
		return await guild.bans.fetch({ user: userId, force: true })
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownBan) {
			return null
		}
		throw error
	}
}
