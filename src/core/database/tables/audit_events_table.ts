import type { ColumnType, Generated } from 'kysely'

export type AuditEventsTable = {
	/** BIGINT UNSIGNED : renvoyé en chaîne (bigNumberStrings). */
	id: Generated<string>
	guild_id: string | null
	actor_user_id: string | null
	event_type: string
	target_type: string | null
	target_id: string | null
	correlation_id: string | null
	/** JSON sérialisé (colonne longtext). */
	payload: string | null
	created_at: ColumnType<Date, Date | undefined, never>
}
