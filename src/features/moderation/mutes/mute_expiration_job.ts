import type { AppContext } from '../../../app/app_context.ts'
import type { ScheduledJob } from '../../../core/scheduler/durable_scheduler.ts'
import { recordSpanError } from '../../../core/telemetry/record_span_error.ts'
import { withSpan } from '../../../core/telemetry/with_span.ts'
import { MuteRepository } from './mute_repository.ts'

const BATCH_SIZE = 25

/** Lève les mutes échus : retire le rôle Muted si le membre est présent, puis clôt la ligne. */
export const muteExpirationJob: ScheduledJob<AppContext> = {
	name: 'mute_expiration',
	everyMs: null,
	run: async (context) => {
		const mutedRoleId = context.config.current.guild.roles.MUTED_ROLE_ID
		const repository = new MuteRepository(context.db.userbot)

		for (const mute of await repository.claimExpired(BATCH_SIZE)) {
			await withSpan(
				'mute.expire',
				{ attributes: { 'userbot.mute.id': mute.id, 'discord.user.id': mute.userId } },
				async (span) => {
					try {
						// Un modérateur a pu révoquer ou remplacer ce mute depuis la réservation.
						if (mutedRoleId !== null && (await repository.isProcessing(mute.id))) {
							const guild = await context.client.guilds.fetch(mute.guildId)
							const member = await guild.members.fetch(mute.userId).catch(() => null)
							if (member?.roles.cache.has(mutedRoleId) === true) {
								await member.roles.remove(mutedRoleId, 'Fin automatique du mute')
							}
						}
						await repository.markExpired(mute.id)
					} catch (error) {
						recordSpanError(span, error)
						context.logger.warn(
							{ error, muteId: mute.id },
							"Levée automatique d'un mute impossible",
						)
						await repository.markFailed(
							mute.id,
							error instanceof Error ? error.message : String(error),
						)
					}
				},
			)
		}
	},
}
