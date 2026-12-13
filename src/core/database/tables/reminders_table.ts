import type { ColumnType, Generated } from 'kysely'

export type ReminderDeliveryType = 'dm' | 'channel'

export type ReminderStatus = 'pending' | 'processing' | 'failed' | 'dead' | 'sent' | 'cancelled'

export type RemindersTable = {
	id: Generated<string>
	guild_id: string
	user_id: string
	channel_id: string | null
	content: string
	due_at: Date
	delivery_type: Generated<ReminderDeliveryType>
	/** BIGINT UNSIGNED : renvoyé en chaîne. */
	recurrence_seconds: string | null
	status: Generated<ReminderStatus>
	attempts: Generated<number>
	next_attempt_at: Date | null
	last_error: string | null
	sent_at: Date | null
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
