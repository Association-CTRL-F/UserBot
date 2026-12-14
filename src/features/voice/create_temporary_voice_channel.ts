import { ChannelType } from 'discord.js'
import type { VoiceState } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

const CHANNEL_NAME_MAX_LENGTH = 100

/**
 * Crée le vocal d'un membre qui vient de rejoindre un salon « créateur » : le salon, ses
 * permissions de propriétaire, la ligne en base (AVANT le déplacement, pour que le départ
 * immédiat du membre soit toujours nettoyé), puis le déplacement du membre.
 */
export async function createTemporaryVoiceChannel(
	newState: VoiceState,
	context: AppContext,
): Promise<void> {
	const member = newState.member
	if (member === null) {
		return
	}
	const repository = new TemporaryVoiceChannelRepository(context.db.userbot)
	const created = await newState.guild.channels.create({
		name: `Vocal de ${member.displayName}`.slice(0, CHANNEL_NAME_MAX_LENGTH),
		type: ChannelType.GuildVoice,
		parent: newState.channel?.parent ?? undefined,
	})

	try {
		await created.permissionOverwrites.edit(member.id, {
			ViewChannel: true,
			Connect: true,
			ManageChannels: true,
			MoveMembers: true,
		})
		await repository.insert(newState.guild.id, created.id, member.id)
	} catch (error) {
		await created.delete().catch(() => null)
		throw error
	}

	try {
		await member.voice.setChannel(created)
	} catch (error) {
		// Le membre n'a pas pu être déplacé (déconnecté entre-temps…) : on retire le salon créé.
		context.logger.warn(
			{ error, channelId: created.id },
			'Déplacement vers le vocal impossible',
		)
		await repository.delete(newState.guild.id, created.id)
		await created.delete().catch(() => null)
	}
}
