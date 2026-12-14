import { ChannelType, PermissionFlagsBits } from 'discord.js'
import type { GuildMember, TextChannel, VoiceBasedChannel } from 'discord.js'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import { buildNoMicChannelName } from './build_no_mic_channel_name.ts'
import { NO_MIC_MEMBER_PERMISSIONS } from './no_mic_permissions.ts'

/**
 * Crée le salon textuel No-mic d'un vocal : visible uniquement des membres présents, en gardant
 * les permissions héritées qui concernent la modération (gestion des messages, rôle muet).
 */
export async function createNoMicChannel(
	voiceChannel: VoiceBasedChannel,
	requester: GuildMember,
): Promise<TextChannel> {
	const guild = voiceChannel.guild
	const channel = await guild.channels.create({
		name: buildNoMicChannelName(voiceChannel.name),
		type: ChannelType.GuildText,
		topic: `Salon temporaire créé pour ${formatDisplayNameAndId(requester.user, requester)}`,
		parent: voiceChannel.parent ?? undefined,
	})
	try {
		const inherited = channel.permissionOverwrites.cache.filter(
			(overwrite) =>
				!(
					overwrite.allow.has(PermissionFlagsBits.ManageMessages) ||
					overwrite.deny.has(PermissionFlagsBits.SendMessages)
				),
		)
		await Promise.all(
			inherited.map((overwrite) =>
				channel.permissionOverwrites.delete(overwrite.id).catch(() => null),
			),
		)
		await Promise.all([
			...voiceChannel.members.map((member) =>
				channel.permissionOverwrites.edit(member.id, NO_MIC_MEMBER_PERMISSIONS),
			),
			channel.permissionOverwrites.edit(guild.id, { ViewChannel: false }),
		])
	} catch (error) {
		await channel.delete().catch(() => null)
		throw error
	}
	return channel
}
