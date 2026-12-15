import type { PermissionsString } from 'discord.js'

/**
 * Ce que le bot peut faire dans un salon : introuvable, invisible pour lui (sans `ViewChannel`,
 * Discord lui masque le salon depuis le 16 novembre 2026), ou visible avec les permissions
 * attendues qui lui manquent.
 */
export type ChannelAccess =
	| { readonly kind: 'missing' }
	| { readonly kind: 'hidden' }
	| { readonly kind: 'visible'; readonly missingPermissions: readonly PermissionsString[] }
