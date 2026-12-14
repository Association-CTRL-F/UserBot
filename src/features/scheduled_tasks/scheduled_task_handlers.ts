import { slowmodeEndTaskHandler } from '../channel_moderation/slowmode_end_task_handler.ts'
import type { ScheduledTaskHandler } from './scheduled_task_handler.ts'

/** Handlers de tâches différées. Phase 6 : ajouter ici `join_role_removal`. */
export const scheduledTaskHandlers: readonly ScheduledTaskHandler[] = [slowmodeEndTaskHandler]
