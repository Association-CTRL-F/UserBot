import { EmbedBuilder } from 'discord.js'
import type { User } from 'discord.js'
import { formatDiscordTimestamp } from '../../../shared/format_discord_timestamp.ts'
import { formatElapsedTime } from '../../../shared/format_elapsed_time.ts'

/** Embed vert publié dans le salon des logs de bannissement quand un ban est levé. */
export function buildUnbanLogEmbed(moderator: User, target: User): EmbedBuilder {
	return new EmbedBuilder()
		.setColor('#57C92A')
		.setAuthor({
			name: `${target.tag} (ID : ${target.id})`,
			iconURL: target.displayAvatarURL(),
		})
		.addFields(
			{ name: 'Mention', value: target.toString(), inline: true },
			{
				name: 'Date de création du compte',
				value: formatDiscordTimestamp(target.createdAt),
				inline: true,
			},
			{ name: 'Âge du compte', value: formatElapsedTime(target.createdAt), inline: true },
		)
		.setFooter({
			iconURL: moderator.displayAvatarURL(),
			text: `Membre débanni par ${moderator.tag}`,
		})
		.setTimestamp(new Date())
}
