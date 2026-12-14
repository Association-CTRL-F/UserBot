import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Message } from 'discord.js'
import type { AppCaches } from '../app/app_caches.ts'

/**
 * Supprime un message au nom du bot en le marquant d'abord, pour que le log de suppression
 * ne l'attribue pas à un modérateur. Un message déjà supprimé n'est pas une erreur.
 * Renvoie `true` si le message a été supprimé par cet appel.
 */
export async function deleteMessageAsBot(
	message: Message,
	caches: Readonly<AppCaches>,
): Promise<boolean> {
	caches.botDeletedMessageIds.add(message.id)
	try {
		await message.delete()
		return true
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMessage) {
			return false
		}
		caches.botDeletedMessageIds.delete(message.id)
		throw error
	}
}
