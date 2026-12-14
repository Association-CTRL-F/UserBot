import type { Guild } from 'discord.js'
import type { TemporaryVoiceChannel } from './temporary_voice_channel.ts'
import type { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

type RemoveOptions = {
	/** Supprime aussi le salon vocal (faux quand il a déjà disparu). */
	readonly deleteVoiceChannel: boolean
}

/**
 * Retire un vocal temporaire : la ligne en base d'abord (les évènements de suppression qui
 * suivent ne retrouvent alors plus rien), puis le salon No-mic associé, puis le vocal.
 */
export async function removeTemporaryVoiceChannel(
	guild: Guild,
	repository: TemporaryVoiceChannelRepository,
	record: Readonly<TemporaryVoiceChannel>,
	options: Readonly<RemoveOptions>,
): Promise<void> {
	await repository.delete(guild.id, record.channelId)
	if (record.pairedTextChannelId !== null) {
		await guild.channels.cache
			.get(record.pairedTextChannelId)
			?.delete('Vocal temporaire supprimé')
			.catch(() => null)
	}
	if (options.deleteVoiceChannel) {
		await guild.channels.cache
			.get(record.channelId)
			?.delete('Vocal temporaire vide')
			.catch(() => null)
	}
}
