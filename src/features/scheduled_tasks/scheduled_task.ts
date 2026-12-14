import type { ScheduledTaskType } from '../../core/database/tables/scheduled_tasks_table.ts'

/** Tâche différée réclamée par le scheduler. */
export type ScheduledTask = {
	readonly id: string
	readonly guildId: string
	readonly type: ScheduledTaskType
	readonly targetId: string
	/** JSON brut : chaque handler le valide avec son propre schéma. */
	readonly rawPayload: string | null
	readonly attempts: number
	readonly dueAt: Date
}
