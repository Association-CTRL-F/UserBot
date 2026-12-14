import { TtlMap } from '../../core/cache/ttl_map.ts'

/** Contexte d'un menu `/staff roles` en attente de sélection. */
export type StaffRolesRequest = {
	readonly reason: string
	/** Seul l'invocateur peut valider le menu. */
	readonly invokerId: string
	/** Membre dont les rôles seront modifiés. */
	readonly targetId: string
}

export const STAFF_ROLES_REQUEST_TTL_MS = 5 * 60_000

/** Demandes en attente, indexées par un jeton aléatoire porté par le customId du menu. */
export const staffRolesRequests = new TtlMap<string, StaffRolesRequest>({ maxSize: 1_000 })
