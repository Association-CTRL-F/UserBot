import type { VoiceState } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { removeTemporaryVoiceChannel } from './remove_temporary_voice_channel.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

/** Un membre quitte un salon : supprime le vocal temporaire vide, sinon retire son accès au No-mic. */
export async function handleVoiceLeave(oldState: VoiceState, context: AppContext): Promise<void> {
	if (oldState.channelId === null) {
		return
	}
	const repository = new TemporaryVoiceChannelRepository(context.db.userbot)
	const record = await repository.findByChannelId(oldState.guild.id, oldState.channelId)
	if (record === null) {
		return
	}
	const channel = oldState.guild.channels.cache.get(oldState.channelId)
	if (channel?.isVoiceBased() !== true) {
		return
	}

	if (channel.members.size === 0) {
		await removeTemporaryVoiceChannel(oldState.guild, repository, record, {
			deleteVoiceChannel: true,
		})
		return
	}
	if (record.pairedTextChannelId !== null) {
		const textChannel = oldState.guild.channels.cache.get(record.pairedTextChannelId)
		if (textChannel !== undefined && 'permissionOverwrites' in textChannel) {
			await textChannel.permissionOverwrites.delete(oldState.id).catch(() => null)
		}
	}
}
