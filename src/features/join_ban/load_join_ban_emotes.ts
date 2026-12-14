import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { AppContext } from '../../app/app_context.ts'
import { TtlMap } from '../../core/cache/ttl_map.ts'
import type { JoinBanEmote } from './join_ban_emote.ts'
import { InvalidJoinBanEmotesError } from './invalid_join_ban_emotes_error.ts'
import { parseJoinBanEmotes } from './parse_join_ban_emotes.ts'

const FILE_NAME = 'banEmotesAtJoin.json'
const CACHE_TTL_MS = 60_000

const cache = new TtlMap<string, readonly JoinBanEmote[]>({ maxSize: 4 })

/**
 * Réactions de bannissement configurées (`banEmotesAtJoin.json`, à côté de la configuration
 * du serveur), relues au plus une fois par minute. Lève `InvalidJoinBanEmotesError` si le
 * fichier est absent ou invalide.
 */
export async function loadJoinBanEmotes(context: AppContext): Promise<readonly JoinBanEmote[]> {
	const path = join(dirname(context.env.CONFIG_PATH), FILE_NAME)
	const cached = cache.get(path)
	if (cached !== undefined) {
		return cached
	}
	let raw: string
	try {
		raw = await readFile(path, 'utf8')
	} catch (error) {
		throw new InvalidJoinBanEmotesError(`Lecture impossible de ${path}`, { cause: error })
	}
	let parsed: unknown
	try {
		parsed = JSON.parse(raw)
	} catch (error) {
		throw new InvalidJoinBanEmotesError(`${path} n'est pas du JSON valide`, { cause: error })
	}
	const emotes = parseJoinBanEmotes(parsed)
	cache.set(path, emotes, CACHE_TTL_MS)
	return emotes
}
