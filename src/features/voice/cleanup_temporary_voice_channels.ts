import type { AppContext } from '../../app/app_context.ts'
import { decideVoiceCleanup } from './decide_voice_cleanup.ts'
import { removeTemporaryVoiceChannel } from './remove_temporary_voice_channel.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

/**
 * Au démarrage : supprime les vocaux temporaires disparus ou vides (avec leur salon No-mic
 * associé, même s'il n'a pas été supprimé avant l'arrêt) et oublie les associations périmées.
 */
export async function cleanupTemporaryVoiceChannels(context: AppContext): Promise<void> {
	const guild = await context.client.guilds.fetch(context.config.current.guild.GUILD_ID)
	await guild.channels.fetch()
	const repository = new TemporaryVoiceChannelRepository(context.db.userbot)

	for (const record of await repository.listByGuild(guild.id)) {
		try {
			const voiceChannel = guild.channels.cache.get(record.channelId)
			const decision = decideVoiceCleanup({
				voiceChannel:
					voiceChannel === undefined
						? null
						: {
								isVoice: voiceChannel.isVoiceBased(),
								memberCount: voiceChannel.isVoiceBased()
									? voiceChannel.members.size
									: 0,
							},
				pairedTextChannelId: record.pairedTextChannelId,
				pairedTextExists:
					record.pairedTextChannelId !== null &&
					guild.channels.cache.has(record.pairedTextChannelId),
			})
			if (decision === 'clear_pairing' && record.pairedTextChannelId !== null) {
				await repository.clearPairedTextChannel(guild.id, record.pairedTextChannelId)
			} else if (decision === 'forget' || decision === 'delete') {
				await removeTemporaryVoiceChannel(guild, repository, record, {
					deleteVoiceChannel: decision === 'delete',
				})
			}
		} catch (error) {
			context.logger.error(
				{ error, channelId: record.channelId },
				'Nettoyage impossible pour un vocal temporaire',
			)
		}
	}
}
