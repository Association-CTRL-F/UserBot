import { defineEvent } from '../../app/events/define_event.ts'
import { removeTemporaryVoiceChannel } from './remove_temporary_voice_channel.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

/**
 * Suppression d'un salon : un vocal temporaire supprimé à la main est retiré de la base avec son
 * salon No-mic ; un salon No-mic supprimé efface l'association (le vocal en recevra un nouveau).
 */
export const channelDeleteEvent = defineEvent({
	event: 'channelDelete',
	execute: async (context, channel) => {
		if (channel.isDMBased() || channel.guild.id !== context.config.current.guild.GUILD_ID) {
			return
		}
		const repository = new TemporaryVoiceChannelRepository(context.db.userbot)
		if (channel.isVoiceBased()) {
			const record = await repository.findByChannelId(channel.guild.id, channel.id)
			if (record !== null) {
				await removeTemporaryVoiceChannel(channel.guild, repository, record, {
					deleteVoiceChannel: false,
				})
			}
			return
		}
		await repository.clearPairedTextChannel(channel.guild.id, channel.id)
	},
})
