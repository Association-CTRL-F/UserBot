import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledJob } from '../../core/scheduler/durable_scheduler.ts'
import { deliverReminder } from './deliver_reminder.ts'
import { ReminderRepository } from './reminder_repository.ts'

const BATCH_SIZE = 25

/** Envoie les rappels échus ; un échec replanifie l'envoi (voir `computeReminderRetry`). */
export const reminderJob: ScheduledJob<AppContext> = {
	name: 'reminders',
	everyMs: null,
	run: async (context) => {
		const repository = new ReminderRepository(context.db.userbot)
		for (const reminder of await repository.claimDue(BATCH_SIZE)) {
			try {
				await deliverReminder(reminder, context)
				await repository.markSent(reminder)
			} catch (error) {
				context.logger.warn(
					{ error, reminderId: reminder.id },
					"Échec de l'envoi d'un rappel",
				)
				await repository.markFailed(
					reminder.id,
					error instanceof Error ? error.message : String(error),
				)
			}
		}
	},
}
