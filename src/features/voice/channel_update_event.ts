import { defineEvent } from '../../app/events/define_event.ts'
import { buildNoMicChannelName } from './build_no_mic_channel_name.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

/** Renommage d'un vocal temporaire : son salon No-mic est renommé en conséquence. */
export const channelUpdateEvent = defineEvent({
	event: 'channelUpdate',
	execute: async (context, oldChannel, newChannel) => {
		if (
			oldChannel.isDMBased() ||
			newChannel.isDMBased() ||
			!newChannel.isVoiceBased() ||
			oldChannel.name === newChannel.name ||
			newChannel.guild.id !== context.config.current.guild.GUILD_ID
		) {
			return
		}
		const record = await new TemporaryVoiceChannelRepository(
			context.db.userbot,
		).findByChannelId(newChannel.guild.id, newChannel.id)
		const textChannelId = record?.pairedTextChannelId ?? null
		if (textChannelId === null) {
			return
		}
		await newChannel.guild.channels.cache
			.get(textChannelId)
			?.edit({ name: buildNoMicChannelName(newChannel.name) })
	},
})
