import { z } from 'zod'
import { InvalidExcludedUserIdsError } from './invalid_excluded_user_ids_error.ts'

const excludedUserIdsSchema = z.array(z.coerce.string())

/** Lit la colonne JSON `excluded_user_ids` (un tableau d'identifiants). */
export function parseExcludedUserIds(raw: string): readonly string[] {
	let json: unknown
	try {
		json = JSON.parse(raw)
	} catch {
		throw new InvalidExcludedUserIdsError('Liste des exclusions illisible')
	}
	const parsed = excludedUserIdsSchema.safeParse(json)
	if (!parsed.success) {
		throw new InvalidExcludedUserIdsError(
			"Liste des exclusions invalide : tableau d'identifiants attendu",
		)
	}
	return parsed.data
}
