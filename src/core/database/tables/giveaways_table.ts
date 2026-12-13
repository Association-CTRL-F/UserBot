import type { ColumnType, Generated } from 'kysely'

export type GiveawayStatus = 'draft' | 'running' | 'drawing' | 'ended' | 'cancelled' | 'failed'

export type GiveawaysTable = {
	id: Generated<string>
	guild_id: string
	prize: string
	/** TINYINT UNSIGNED : renvoyé en nombre. */
	winner_count: number
	channel_id: string
	/** BIGINT UNSIGNED : renvoyé en chaîne. */
	duration_ms: string
	host_user_id: string
	message_id: string | null
	/** JSON sérialisé (colonne longtext) : tableau d'identifiants, à valider avec Zod. */
	excluded_user_ids: string
	status: Generated<GiveawayStatus>
	starts_at: Date | null
	ends_at: Date | null
	drawn_at: Date | null
	failure_reason: string | null
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
