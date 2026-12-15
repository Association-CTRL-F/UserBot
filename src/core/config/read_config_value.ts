import { isPlainObject } from '../../shared/is_plain_object.ts'

/** Valeur d'une clé pointée (`guild.channels.REPORT_CHANNEL_ID`), `undefined` si le chemin n'existe pas. */
export function readConfigValue(config: unknown, key: string): unknown {
	let value: unknown = config
	for (const part of key.split('.')) {
		if (!isPlainObject(value) || !Object.hasOwn(value, part)) {
			return undefined
		}
		value = value[part]
	}
	return value
}
