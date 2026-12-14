import type { ColumnType, Generated } from 'kysely'

export type ScheduledTaskType = 'slowmode_end' | 'join_role_removal'

export type ScheduledTaskStatus = 'pending' | 'processing' | 'failed'

export type ScheduledTasksTable = {
	id: Generated<string>
	guild_id: string
	task_type: ScheduledTaskType
	target_id: string
	/** JSON sérialisé (colonne longtext), à valider avec Zod. */
	payload: string | null
	due_at: Date
	status: Generated<ScheduledTaskStatus>
	attempts: Generated<number>
	next_attempt_at: Date | null
	last_error: string | null
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
