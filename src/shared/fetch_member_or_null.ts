import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Guild, GuildMember } from 'discord.js'

/** Récupère un membre du serveur ; `null` s'il l'a quitté. Les autres erreurs sont relancées. */
export async function fetchMemberOrNull(guild: Guild, userId: string): Promise<GuildMember | null> {
	try {
		return await guild.members.fetch(userId)
	} catch (error) {
		if (
			error instanceof DiscordAPIError &&
			(error.code === RESTJSONErrorCodes.UnknownMember ||
				error.code === RESTJSONErrorCodes.UnknownUser)
		) {
			return null
		}
		throw error
	}
}
