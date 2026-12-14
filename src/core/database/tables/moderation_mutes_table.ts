import type { ColumnType, Generated } from 'kysely'

export type ModerationMuteStatus = 'active' | 'processing' | 'expired' | 'revoked' | 'failed'

export type ModerationMutesTable = {
	id: Generated<string>
	guild_id: string
	user_id: string
	moderator_user_id: string | null
	reason: string | null
	starts_at: Date
	ends_at: Date
	status: Generated<ModerationMuteStatus>
	last_error: string | null
	/** TINYINT UNSIGNED : renvoyé en nombre. */
	attempts: Generated<number>
	next_attempt_at: Date | null
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
	/** Colonne générée : user_id tant que le mute est actif ou en cours, sinon NULL. Lecture seule. */
	active_user_id: ColumnType<string | null, never, never>
}
