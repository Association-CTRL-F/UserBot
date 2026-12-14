import { TtlMap } from '../../core/cache/ttl_map.ts'

/** Durée pendant laquelle on ne retente pas de corriger le pseudo d'un même membre. */
export const NICKNAME_RETRY_DELAY_MS = 3_600_000

/** Membres dont le pseudo a été traité récemment (clé `serveur:membre`), pour ne jamais boucler. */
export const nicknameAttemptsCache = new TtlMap<string, true>({ maxSize: 20_000 })
