import type { z } from 'zod'
import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledTaskType } from '../../core/database/tables/scheduled_tasks_table.ts'
import type { ScheduledTask } from './scheduled_task.ts'
import type { ScheduledTaskHandler } from './scheduled_task_handler.ts'

type TypedTaskHandlerDefinition<TSchema extends z.ZodType> = {
	readonly type: ScheduledTaskType
	readonly payloadSchema: TSchema
	readonly run: (
		task: Readonly<ScheduledTask>,
		payload: z.output<TSchema>,
		context: AppContext,
	) => Promise<void>
}

/** Construit un handler dont le payload JSON est validé par Zod avant l'exécution. */
export function defineScheduledTaskHandler<TSchema extends z.ZodType>(
	definition: Readonly<TypedTaskHandlerDefinition<TSchema>>,
): ScheduledTaskHandler {
	return {
		type: definition.type,
		run: async (task, context) => {
			const payload = definition.payloadSchema.parse(
				task.rawPayload === null ? null : JSON.parse(task.rawPayload),
			)
			await definition.run(task, payload, context)
		},
	}
}
