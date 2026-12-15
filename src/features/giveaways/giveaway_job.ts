import type { AppContext } from '../../app/app_context.ts'
import type { ScheduledJob } from '../../core/scheduler/durable_scheduler.ts'
import { recordSpanError } from '../../core/telemetry/record_span_error.ts'
import { withSpan } from '../../core/telemetry/with_span.ts'
import { drawGiveaway } from './draw_giveaway.ts'
import { GiveawayRepository } from './giveaway_repository.ts'

const BATCH_SIZE = 10

/** Tire les giveaways dont la fin est atteinte ; un échec les marque `failed` (reroll possible). */
export const giveawayJob: ScheduledJob<AppContext> = {
	name: 'giveaways',
	everyMs: null,
	run: async (context) => {
		const repository = new GiveawayRepository(context.db.userbot)
		for (const giveaway of await repository.claimDue(BATCH_SIZE)) {
			await withSpan(
				'giveaway.draw',
				{ attributes: { 'userbot.giveaway.id': giveaway.id } },
				async (span) => {
					try {
						const draw = await drawGiveaway(context, giveaway)
						await repository.finish(giveaway.id, draw.winnerIds, draw.excludedUserIds)
					} catch (error) {
						recordSpanError(span, error)
						context.logger.error(
							{ error, giveawayId: giveaway.id },
							'Échec du tirage d’un giveaway',
						)
						await repository.fail(
							giveaway.id,
							error instanceof Error ? error.message : String(error),
						)
					}
				},
			)
		}
	},
}
