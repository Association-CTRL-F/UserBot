import { slowmodeEndTaskHandler } from '../channel_moderation/slowmode_end_task_handler.ts'
import { joinRoleRemovalTaskHandler } from '../onboarding/join_role_removal_task_handler.ts'
import type { ScheduledTaskHandler } from './scheduled_task_handler.ts'

/** Handlers de tâches différées. */
export const scheduledTaskHandlers: readonly ScheduledTaskHandler[] = [
	slowmodeEndTaskHandler,
	joinRoleRemovalTaskHandler,
]
