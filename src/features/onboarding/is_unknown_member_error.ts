import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'

/** Vrai quand Discord signale que le membre a quitté le serveur entre-temps. */
export function isUnknownMemberError(error: unknown): boolean {
	return error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMember
}
