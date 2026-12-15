import { PermissionFlagsBits } from 'discord.js'

type PermissionSet = { readonly has: (permission: bigint) => boolean }

/**
 * Une seule de ces permissions suffit pour toutes les décisions (bannir, lever, garder), comme
 * dans l'ancien bot : en prod, le rôle Staff n'a que « Gérer les messages » et bannit déjà avec
 * `/ban` grâce aux réglages du serveur.
 */
const MODERATION_PERMISSIONS: readonly bigint[] = [
	PermissionFlagsBits.Administrator,
	PermissionFlagsBits.BanMembers,
	PermissionFlagsBits.ModerateMembers,
	PermissionFlagsBits.ManageMessages,
]

export function canHandleSpamAction(permissions: PermissionSet): boolean {
	return MODERATION_PERMISSIONS.some((permission) => permissions.has(permission))
}
