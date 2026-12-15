import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledJob } from '../../core/scheduler/durable_scheduler.ts'
import { recordSpanError } from '../../core/telemetry/record_span_error.ts'
import { withSpan } from '../../core/telemetry/with_span.ts'
import { JoinBanPromptRepository } from './join_ban_prompt_repository.ts'
import { removeBotReactions } from './remove_bot_reactions.ts'

const BATCH_SIZE = 25
const MINUTE_MS = 60_000

/**
 * Clôt les propositions de ban échues (12 h sans réaction, ou 5 min sans confirmation : on
 * abandonne, comme avant), retire les réactions du bot, puis purge l'historique ancien.
 */
export const joinBanExpirationJob: ScheduledJob<AppContext> = {
	name: 'join_ban_expiration',
	everyMs: MINUTE_MS,
	run: async (context) => {
		const repository = new JoinBanPromptRepository(context.db.userbot)

		for (const prompt of await repository.listDue(BATCH_SIZE)) {
			await withSpan(
				'join_ban.expire',
				{ attributes: { 'discord.message.id': prompt.messageId } },
				async (span) => {
					if (prompt.status === 'done' || prompt.status === 'expired') {
						return
					}
					if (!(await repository.markExpired(prompt.messageId, prompt.status))) {
						return
					}
					try {
						const channel = await context.client.channels.fetch(prompt.channelId)
						if (channel?.isTextBased()) {
							const message = await channel.messages.fetch(prompt.messageId)
							await removeBotReactions(message)
						}
					} catch (error) {
						recordSpanError(span, error)
						// Message ou salon supprimés : il n'y a plus rien à nettoyer.
						context.logger.debug(
							{ error, messageId: prompt.messageId },
							'Nettoyage des réactions de bannissement impossible',
						)
					}
				},
			)
		}

		const purged = await repository.purgeFinishedOlderThan(
			context.env.TASK_HISTORY_RETENTION_DAYS,
		)
		if (purged > 0) {
			context.logger.info({ purged }, 'Purge des propositions de bannissement terminées')
		}
	},
}
