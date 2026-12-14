import { z } from 'zod'
import type { JoinBanEmote } from './join_ban_emote.ts'
import { InvalidJoinBanEmotesError } from './invalid_join_ban_emotes_error.ts'

const emotesSchema = z.array(
	z.tuple([z.string().trim().min(1, 'emoji vide'), z.string().trim().min(1, 'raison vide')]),
)

/**
 * Valide le contenu de `banEmotesAtJoin.json` : `[[emoji ou id, raison], ...]`. Les emojis en
 * double sont ignorés (la première raison l'emporte). Lève `InvalidJoinBanEmotesError`.
 */
export function parseJoinBanEmotes(raw: unknown): readonly JoinBanEmote[] {
	const result = emotesSchema.safeParse(raw)
	if (!result.success) {
		const issues = result.error.issues.map(
			(issue) => `${issue.path.join('.') || 'racine'} : ${issue.message}`,
		)
		throw new InvalidJoinBanEmotesError(
			`Format invalide (attendu : [["emoji", "raison"], ...]) — ${issues.join(' ; ')}`,
		)
	}
	const emotes = new Map<string, string>()
	for (const [key, reason] of result.data) {
		if (!emotes.has(key)) {
			emotes.set(key, reason)
		}
	}
	if (emotes.size === 0) {
		throw new InvalidJoinBanEmotesError('Aucune réaction de bannissement configurée')
	}
	return [...emotes].map(([key, reason]) => ({ key, reason }))
}
