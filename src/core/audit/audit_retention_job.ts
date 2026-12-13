import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledJob } from '../scheduler/durable_scheduler.ts'

const DAY_MS = 24 * 60 * 60 * 1000

export const auditRetentionJob: ScheduledJob<AppContext> = {
	name: 'audit_retention',
	everyMs: DAY_MS,
	run: async (context) => {
		const limit = new Date(Date.now() - context.env.AUDIT_RETENTION_DAYS * DAY_MS)
		const result = await context.db.userbot
			.deleteFrom('audit_events')
			.where('created_at', '<', limit)
			.executeTakeFirst()
		context.logger.info(
			{
				deleted: String(result.numDeletedRows),
				retentionDays: context.env.AUDIT_RETENTION_DAYS,
			},
			"Purge de l'historique d'audit terminée",
		)
	},
}
