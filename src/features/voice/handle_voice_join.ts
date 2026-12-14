import type { VoiceState } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { createTemporaryVoiceChannel } from './create_temporary_voice_channel.ts'
import { NO_MIC_MEMBER_PERMISSIONS } from './no_mic_permissions.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

/** Un membre rejoint un salon : crée son vocal s'il rejoint un salon « créateur », sinon l'ajoute au No-mic. */
export async function handleVoiceJoin(newState: VoiceState, context: AppContext): Promise<void> {
	if (newState.channelId === null) {
		return
	}
	if (
		context.config.current.guild.managers.VOICE_MANAGER_CHANNELS_IDS.includes(
			newState.channelId,
		)
	) {
		await createTemporaryVoiceChannel(newState, context)
		return
	}

	const repository = new TemporaryVoiceChannelRepository(context.db.userbot)
	const record = await repository.findByChannelId(newState.guild.id, newState.channelId)
	const textChannelId = record?.pairedTextChannelId ?? null
	if (textChannelId === null) {
		return
	}
	const textChannel = newState.guild.channels.cache.get(textChannelId)
	if (textChannel !== undefined && 'permissionOverwrites' in textChannel) {
		await textChannel.permissionOverwrites.edit(newState.id, NO_MIC_MEMBER_PERMISSIONS)
	}
}
