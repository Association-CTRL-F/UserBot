import { ModerationInvalidInputError } from '../moderation_invalid_input_error.ts'

const MAX_MEMBERS = 25

/** Extrait les identifiants Discord (mentions ou IDs) d'un texte libre : dédoublonnés, 1 à 25. */
export function parseMemberIds(value: string): readonly string[] {
	const ids = [...new Set(value.match(/\d{17,20}/g) ?? [])]
	if (ids.length === 0 || ids.length > MAX_MEMBERS) {
		throw new ModerationInvalidInputError(`Fournis entre 1 et ${MAX_MEMBERS} membres valides.`)
	}
	return ids
}
