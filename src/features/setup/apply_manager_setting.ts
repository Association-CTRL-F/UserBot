import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import type { ManagerSettingKey } from './manager_setting_choices.ts'

/**
 * Configuration candidate après `/setup manager` : `raw` est une liste d'identifiants séparés par
 * des virgules, ou `off` (sans tenir compte de la casse) pour vider la liste. Les identifiants
 * sont validés par le schéma, pas ici.
 */
export function applyManagerSetting(
	config: Readonly<GuildConfig>,
	key: ManagerSettingKey,
	raw: string,
): unknown {
	const value = raw.trim().toLowerCase() === 'off' ? '' : raw
	return {
		...config,
		guild: { ...config.guild, managers: { ...config.guild.managers, [key]: value } },
	}
}
