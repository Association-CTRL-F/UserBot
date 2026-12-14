import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledJob } from '../../core/scheduler/durable_scheduler.ts'
import { SpamReportRepository } from './spam_report_repository.ts'

const DAY_MS = 24 * 60 * 60 * 1000

/** Purge quotidienne des signalements de spam déjà traités. */
export const spamRetentionJob: ScheduledJob<AppContext> = {
	name: 'spam_retention',
	everyMs: DAY_MS,
	run: async (context) => {
		const days = context.env.TASK_HISTORY_RETENTION_DAYS
		const deleted = await new SpamReportRepository(context.db.userbot).purgeHandledOlderThan(
			days,
		)
		context.logger.info(
			{ deleted, retentionDays: days },
			'Purge des signalements de spam traités terminée',
		)
	},
}
