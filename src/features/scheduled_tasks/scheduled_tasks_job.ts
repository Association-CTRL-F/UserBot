import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledJob } from '../../core/scheduler/durable_scheduler.ts'
import { recordSpanError } from '../../core/telemetry/record_span_error.ts'
import { withSpan } from '../../core/telemetry/with_span.ts'
import { runScheduledTask } from './run_scheduled_task.ts'
import { ScheduledTaskRepository } from './scheduled_task_repository.ts'
import { scheduledTaskHandlers } from './scheduled_task_handlers.ts'

const CLAIM_BATCH_SIZE = 25

/** À chaque passage : réclame les tâches différées échues et les confie à leur handler. */
export const scheduledTasksJob: ScheduledJob<AppContext> = {
	name: 'scheduled-tasks',
	everyMs: null,
	run: async (context) => {
		const repository = new ScheduledTaskRepository(context.db.userbot)
		const tasks = await repository.claimDue(CLAIM_BATCH_SIZE)
		for (const task of tasks) {
			await withSpan(
				`scheduled_task ${task.type}`,
				{
					attributes: {
						'userbot.task.id': task.id,
						'userbot.task.target_id': task.targetId,
					},
				},
				async (span) => {
					try {
						await runScheduledTask(task, scheduledTaskHandlers, context)
						await repository.complete(task.id)
					} catch (error) {
						recordSpanError(span, error)
						context.logger.error(
							{ error, taskId: task.id, type: task.type, targetId: task.targetId },
							'Échec d’une tâche différée',
						)
						await repository.fail(
							task.id,
							error instanceof Error ? error.message : String(error),
						)
					}
				},
			)
		}
	},
}
