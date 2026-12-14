import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledTask } from './scheduled_task.ts'
import type { ScheduledTaskHandler } from './scheduled_task_handler.ts'

/** Exécute une tâche avec le handler de son type ; échoue s'il n'y en a pas. */
export async function runScheduledTask(
	task: Readonly<ScheduledTask>,
	handlers: readonly ScheduledTaskHandler[],
	context: AppContext,
): Promise<void> {
	const handler = handlers.find((candidate) => candidate.type === task.type)
	if (!handler) {
		throw new Error(`Aucun handler pour le type de tâche « ${task.type} »`)
	}
	await handler.run(task, context)
}
