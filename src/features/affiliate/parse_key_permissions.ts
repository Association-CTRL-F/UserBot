import { z } from 'zod'

const permissionsSchema = z.array(z.string())

/** Permissions d'une clé (JSON) ; une valeur absente donne aucune permission, un JSON invalide `null`. */
export function parseKeyPermissions(raw: string | null): readonly string[] | null {
	if (raw === null) {
		return []
	}
	let json: unknown
	try {
		json = JSON.parse(raw)
	} catch {
		return null
	}
	const result = permissionsSchema.safeParse(json)
	return result.success ? result.data : null
}
