import { CannotSendMessagesToThisUserErrorCodes, DiscordAPIError } from 'discord.js'

/**
 * Vrai quand Discord refuse un message privé (MP fermés, bot bloqué). Discord répond selon les
 * cas 50007 ou 50278 (« no mutual guilds »), même quand le membre est encore sur le serveur.
 */
export function isDmBlockedError(error: unknown): boolean {
	return (
		error instanceof DiscordAPIError &&
		CannotSendMessagesToThisUserErrorCodes.some((code) => code === error.code)
	)
}
