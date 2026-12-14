import type { Guild, Role } from 'discord.js'
import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'

export type StaffRoles = {
	readonly editeurs: Role
	readonly modo: Role
	readonly certifie: Role
}

async function fetchConfiguredRole(guild: Guild, roleId: string | null): Promise<Role> {
	const role = roleId === null ? null : await guild.roles.fetch(roleId)
	if (role === null) {
		throw new MissingConfigurationError('Impossible de récupérer un ou plusieurs rôles 😕')
	}
	return role
}

/** Les trois rôles staff configurés ; échoue si l'un n'est pas configuré ou n'existe plus. */
export async function resolveStaffRoles(
	guild: Guild,
	roles: Readonly<GuildConfig['guild']['roles']>,
): Promise<StaffRoles> {
	const [editeurs, modo, certifie] = await Promise.all([
		fetchConfiguredRole(guild, roles.STAFF_EDITEURS_ROLE_ID),
		fetchConfiguredRole(guild, roles.MODO_ROLE_ID),
		fetchConfiguredRole(guild, roles.CERTIF_ROLE_ID),
	])
	return { editeurs, modo, certifie }
}
