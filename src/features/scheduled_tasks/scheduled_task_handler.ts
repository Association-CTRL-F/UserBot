import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledTaskType } from '../../core/database/tables/scheduled_tasks_table.ts'
import type { ScheduledTask } from './scheduled_task.ts'

/** Exécute une tâche arrivée à échéance. Une exception déclenche un nouvel essai différé. */
export type ScheduledTaskHandler = {
	readonly type: ScheduledTaskType
	readonly run: (task: Readonly<ScheduledTask>, context: AppContext) => Promise<void>
}
