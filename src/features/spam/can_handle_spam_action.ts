import { PermissionFlagsBits } from 'discord.js'

type PermissionSet = { readonly has: (permission: bigint) => boolean }

/**
 * Une seule de ces permissions suffit pour toutes les décisions (bannir, lever, garder) :
 * en prod, le rôle Staff n'a que « Gérer les messages » et bannit déjà avec
 * `/ban` grâce aux réglages du serveur. Passer les permissions du membre sur le serveur, pas celles
 * du salon.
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
