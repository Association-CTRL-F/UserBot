import { isPlainObject } from '../../shared/is_plain_object.ts'
import { guildConfigSchema } from './guild_config_schema.ts'

/** Seule clé jamais surchargée en base : le bot en a besoin pour lire la base elle-même. */
const FILE_ONLY_KEYS = new Set(['guild.GUILD_ID'])

function leafPaths(value: unknown, prefix: string): string[] {
	if (!isPlainObject(value)) {
		return [prefix]
	}
	return Object.entries(value).flatMap(([key, child]) =>
		leafPaths(child, prefix === '' ? key : `${prefix}.${key}`),
	)
}

/**
 * Clés de configuration modifiables à chaud et enregistrables en base (`guild.channels.X`,
 * `timezone`…), déduites du schéma : une clé ajoutée au schéma devient modifiable d'office.
 */
export const OVERRIDABLE_CONFIG_KEYS: readonly string[] = leafPaths(
	guildConfigSchema.parse({ guild: { GUILD_ID: '100000000000000000' } }),
	'',
).filter((key) => !FILE_ONLY_KEYS.has(key))
