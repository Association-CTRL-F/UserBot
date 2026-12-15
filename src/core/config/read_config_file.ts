import { readFile } from 'node:fs/promises'
import type { GuildConfig } from './guild_config_schema.ts'
import { InvalidConfigError } from './invalid_config_error.ts'
import { parseGuildConfig } from './parse_guild_config.ts'

/** Lit et valide config.json (sans les valeurs en base) ; lève `InvalidConfigError`. */
export async function readConfigFile(path: string): Promise<GuildConfig> {
	let raw: string
	try {
		raw = await readFile(path, 'utf8')
	} catch (error) {
		throw new InvalidConfigError(`Impossible de lire le fichier de configuration (${path})`, {
			cause: error,
		})
	}
	let parsed: unknown
	try {
		parsed = JSON.parse(raw)
	} catch (error) {
		throw new InvalidConfigError(
			`Le fichier de configuration (${path}) n'est pas du JSON valide`,
			{ cause: error },
		)
	}
	return parseGuildConfig(parsed)
}
