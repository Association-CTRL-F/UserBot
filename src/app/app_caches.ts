import { TtlSet } from '../core/cache/ttl_set.ts'

/** Caches mémoire partagés entre domaines (anti-doublons, marqueurs temporaires). */
export type AppCaches = {
	/** Messages supprimés volontairement par le bot : le log de suppression les ignore. */
	readonly botDeletedMessageIds: TtlSet<string>
}

export function createAppCaches(): AppCaches {
	return {
		botDeletedMessageIds: new TtlSet({ maxSize: 20_000 }),
	}
}
