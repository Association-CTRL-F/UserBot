import { isPlainObject } from '../../shared/is_plain_object.ts'

/** Clés pointées des valeurs d'une configuration (`guild.channels.REPORT_CHANNEL_ID`…). */
export function configLeafKeys(config: unknown, prefix = ''): string[] {
	if (!isPlainObject(config)) {
		return prefix === '' ? [] : [prefix]
	}
	return Object.entries(config).flatMap(([key, child]) =>
		configLeafKeys(child, prefix === '' ? key : `${prefix}.${key}`),
	)
}
