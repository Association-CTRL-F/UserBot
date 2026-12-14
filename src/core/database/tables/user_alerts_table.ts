import type { ColumnType, Generated } from 'kysely'

export type UserAlertsTable = {
	id: Generated<string>
	guild_id: Generated<string>
	user_id: string
	/** Collation utf8mb4_bin : la comparaison distingue casse et accents. */
	trigger_text: string
	is_active: Generated<number>
	/** INT UNSIGNED : renvoyé en nombre. */
	cooldown_seconds: Generated<number>
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
