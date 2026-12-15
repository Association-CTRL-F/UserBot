import { isDeepStrictEqual } from 'node:util'
import { OVERRIDABLE_CONFIG_KEYS } from './overridable_config_keys.ts'
import { readConfigValue } from './read_config_value.ts'

/**
 * Surcharges nécessaires pour obtenir `next` à partir de la configuration du fichier : chaque clé
 * modifiable dont la valeur diffère de celle du fichier. Une valeur revenue à celle du fichier
 * n'est donc plus une surcharge.
 */
export function diffConfigOverrides(fileConfig: unknown, next: unknown): Map<string, unknown> {
	const overrides = new Map<string, unknown>()
	for (const key of OVERRIDABLE_CONFIG_KEYS) {
		const value = readConfigValue(next, key)
		if (!isDeepStrictEqual(value, readConfigValue(fileConfig, key))) {
			overrides.set(key, value)
		}
	}
	return overrides
}
