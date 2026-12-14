import { PermissionFlagsBits } from 'discord.js'
import type { SpamAction } from './spam_action.ts'

type PermissionSet = { readonly has: (permission: bigint) => boolean }

/** Permissions nécessaires par décision (une seule suffit) ; l'administrateur passe toujours. */
const REQUIRED_PERMISSIONS: Readonly<Record<SpamAction, readonly bigint[]>> = {
	ban: [PermissionFlagsBits.BanMembers],
	lift: [PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageRoles],
	keep: [PermissionFlagsBits.ManageMessages],
}

export function canHandleSpamAction(permissions: PermissionSet, action: SpamAction): boolean {
	return (
		permissions.has(PermissionFlagsBits.Administrator) ||
		REQUIRED_PERMISSIONS[action].some((permission) => permissions.has(permission))
	)
}
