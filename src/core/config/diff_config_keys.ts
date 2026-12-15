import { isDeepStrictEqual } from 'node:util'
import { configLeafKeys } from './config_leaf_keys.ts'
import { readConfigValue } from './read_config_value.ts'

/** Clés dont la valeur diffère entre deux configurations validées, triées. */
export function diffConfigKeys(left: unknown, right: unknown): string[] {
	const keys = new Set([...configLeafKeys(left), ...configLeafKeys(right)])
	return [...keys]
		.filter(
			(key) => !isDeepStrictEqual(readConfigValue(left, key), readConfigValue(right, key)),
		)
		.sort()
}
