import { PermissionFlagsBits } from 'discord.js'
import type { GuildMember } from 'discord.js'
import type { GuildConfig } from '../../core/config/guild_config_schema.ts'

const IMMUNE_PERMISSIONS = [
	PermissionFlagsBits.Administrator,
	PermissionFlagsBits.BanMembers,
	PermissionFlagsBits.ModerateMembers,
	PermissionFlagsBits.ManageMessages,
] as const

/** Staff exclu de la détection : permissions de modération ou rôles staff configurés. Membre introuvable = exclu. */
export function isSpamImmune(
	member: GuildMember | null,
	roles: Readonly<GuildConfig['guild']['roles']>,
): boolean {
	if (member === null) {
		return true
	}
	if (IMMUNE_PERMISSIONS.some((permission) => member.permissions.has(permission))) {
		return true
	}
	const immuneRoleIds = [
		roles.STAFF_EDITEURS_ROLE_ID,
		roles.MODO_ROLE_ID,
		roles.CERTIF_ROLE_ID,
	].filter((roleId) => roleId !== null)
	return member.roles.cache.some((role) => immuneRoleIds.includes(role.id))
}
