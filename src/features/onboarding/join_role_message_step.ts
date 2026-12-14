import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { MessageStep } from '../messages/message_step.ts'
import { ScheduledTaskRepository } from '../scheduled_tasks/scheduled_task_repository.ts'

/** Retire le rôle d'arrivée dès que le membre écrit ailleurs que dans le salon de discussion. */
export const joinRoleMessageStep: MessageStep = {
	name: 'joinRole',
	run: async (message, context) => {
		const { channels, roles } = context.config.current.guild
		const member = message.member
		if (
			member === null ||
			roles.JOIN_ROLE_ID === null ||
			channels.BLABLA_CHANNEL_ID === null ||
			message.channelId === channels.BLABLA_CHANNEL_ID ||
			!member.roles.cache.has(roles.JOIN_ROLE_ID)
		) {
			return 'continue'
		}
		try {
			await member.roles.remove(roles.JOIN_ROLE_ID)
		} catch (error) {
			// Un membre parti entre-temps n'est pas une erreur ; le reste remonte au pipeline.
			if (!(
				error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMember
			)) {
				throw error
			}
		}
		await new ScheduledTaskRepository(context.db.userbot).cancel(
			message.guildId,
			'join_role_removal',
			member.id,
		)
		return 'continue'
	},
}
