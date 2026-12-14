import type { AppContext } from '../../../app/app_context.ts'
import type { ScheduledJob } from '../../../core/scheduler/durable_scheduler.ts'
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
				context.logger.warn(
					{ error, muteId: mute.id },
					"Levée automatique d'un mute impossible",
				)
				await repository.markFailed(
					mute.id,
					error instanceof Error ? error.message : String(error),
				)
			}
		}
	},
}
