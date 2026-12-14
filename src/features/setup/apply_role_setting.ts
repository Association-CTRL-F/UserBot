import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import type { RoleSettingKey } from './role_setting_choices.ts'

/** Configuration candidate après `/setup role` : le rôle `roleId` remplace celui de `key`. */
export function applyRoleSetting(
	config: Readonly<GuildConfig>,
	key: RoleSettingKey,
	roleId: string,
): unknown {
	return {
		...config,
		guild: { ...config.guild, roles: { ...config.guild.roles, [key]: roleId } },
	}
}
