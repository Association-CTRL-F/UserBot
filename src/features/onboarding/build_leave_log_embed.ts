import { EmbedBuilder } from 'discord.js'
import type { GuildMember, PartialGuildMember } from 'discord.js'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import { formatElapsedTime } from '../../shared/format_elapsed_time.ts'

const LEAVE_COLOR = 0xc9572a

/** Entrée du salon d'arrivées/départs quand un membre quitte le serveur (membre éventuellement partiel). */
export function buildLeaveLogEmbed(member: GuildMember | PartialGuildMember): EmbedBuilder {
	const embed = new EmbedBuilder()
		.setColor(LEAVE_COLOR)
		.setAuthor({
			name: formatDisplayNameAndId(member.user, member),
			iconURL: member.user.displayAvatarURL(),
		})
		.addFields(
			{ name: 'Mention', value: member.toString(), inline: true },
			{
				name: 'Date de création du compte',
				value: formatDiscordTimestamp(member.user.createdAt),
				inline: true,
			},
			{
				name: 'Âge du compte',
				value: formatElapsedTime(member.user.createdAt),
				inline: true,
			},
		)
		.setFooter({ text: 'Un utilisateur a quitté le serveur' })
		.setTimestamp(new Date())
	if (member.joinedAt !== null) {
		embed.addFields(
			{
				name: 'Serveur rejoint le',
				value: formatDiscordTimestamp(member.joinedAt),
				inline: true,
			},
			{
				name: 'Était sur le serveur depuis',
				value: formatElapsedTime(member.joinedAt),
				inline: true,
			},
		)
	}
	return embed
}
