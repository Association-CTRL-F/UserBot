import { EmbedBuilder } from 'discord.js'
import type { GuildMember } from 'discord.js'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import { formatElapsedTime } from '../../shared/format_elapsed_time.ts'

const JOIN_COLOR = 0x57c92a

/** Entrée du salon d'arrivées/départs quand un membre rejoint le serveur. */
export function buildJoinLogEmbed(member: GuildMember): EmbedBuilder {
	return new EmbedBuilder()
		.setColor(JOIN_COLOR)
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
		.setFooter({ text: 'Un utilisateur a rejoint le serveur' })
		.setTimestamp(new Date())
}
