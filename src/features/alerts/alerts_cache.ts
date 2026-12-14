import { TtlMap } from '../../core/cache/ttl_map.ts'
import type { Alert } from './alert_repository.ts'

/**
 * Alertes actives par serveur, partagées entre l'étape de messages (lecture) et `/alertme`
 * (invalidation après création ou suppression) pour que les changements soient immédiats.
 */
export const alertsCache = new TtlMap<string, readonly Alert[]>({ maxSize: 100 })
