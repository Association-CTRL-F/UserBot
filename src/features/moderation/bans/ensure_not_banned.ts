import type { Guild } from 'discord.js'
import { AlreadyBannedError } from './already_banned_error.ts'
import { fetchBan } from './fetch_ban.ts'

/** Lève `AlreadyBannedError` si l'utilisateur est déjà banni. */
export async function ensureNotBanned(guild: Guild, userId: string): Promise<void> {
	if ((await fetchBan(guild, userId)) !== null) {
		throw new AlreadyBannedError('Cet utilisateur est déjà banni 😕')
	}
}
