import { isPlainObject } from '../../shared/is_plain_object.ts'

function withValue(target: unknown, parts: readonly string[], value: unknown): unknown {
	const [head, ...rest] = parts
	if (head === undefined) {
		return value
	}
	const base = isPlainObject(target) ? target : {}
	return { ...base, [head]: withValue(base[head], rest, value) }
}

/**
 * Configuration candidate : la configuration du fichier, où chaque clé pointée de `overrides`
 * (`guild.channels.REPORT_CHANNEL_ID` → valeur) remplace celle du fichier. Rien n'est validé ici.
 */
export function applyConfigOverrides(
	fileConfig: unknown,
	overrides: ReadonlyMap<string, unknown>,
): unknown {
	let candidate = fileConfig
	for (const [key, value] of overrides) {
		candidate = withValue(candidate, key.split('.'), value)
	}
	return candidate
}
