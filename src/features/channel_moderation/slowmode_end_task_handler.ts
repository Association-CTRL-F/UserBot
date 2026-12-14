import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Client } from 'discord.js'
import { defineScheduledTaskHandler } from '../scheduled_tasks/define_scheduled_task_handler.ts'
import { slowmodeEndPayloadSchema } from './slowmode_end_payload_schema.ts'

async function fetchChannelOrNull(
	client: Client,
	channelId: string,
): ReturnType<Client['channels']['fetch']> {
	try {
		return await client.channels.fetch(channelId)
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownChannel) {
			return null
		}
		throw error
	}
}

/** Fin d'un mode lent temporaire : remet le délai à 0 si personne ne l'a modifié entre-temps. */
export const slowmodeEndTaskHandler = defineScheduledTaskHandler({
	type: 'slowmode_end',
	payloadSchema: slowmodeEndPayloadSchema,
	run: async (task, payload, context) => {
		const channel = await fetchChannelOrNull(context.client, task.targetId)
		if (channel === null || !('setRateLimitPerUser' in channel)) {
			return
		}
		if (channel.rateLimitPerUser !== payload.rateLimitPerUser) {
			return
		}
		await channel.setRateLimitPerUser(0, 'Fin du mode lent temporaire')
		if (channel.isSendable()) {
			await channel.send({ content: 'Mode lent désactivé 👌' })
		}
	},
})
