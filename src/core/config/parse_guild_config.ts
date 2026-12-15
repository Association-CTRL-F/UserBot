import { guildConfigSchema } from './guild_config_schema.ts'
import type { GuildConfig } from './guild_config_schema.ts'
import { InvalidConfigError } from './invalid_config_error.ts'

/** Valide une configuration candidate ; lève `InvalidConfigError` avec la liste des erreurs. */
export function parseGuildConfig(candidate: unknown): GuildConfig {
	const result = guildConfigSchema.safeParse(candidate)
	if (result.success) {
		return result.data
	}
	const issues = result.error.issues.map(
		(issue) => `- ${issue.path.join('.') || 'racine'} : ${issue.message}`,
	)
	throw new InvalidConfigError(`Configuration invalide :\n${issues.join('\n')}`)
}
