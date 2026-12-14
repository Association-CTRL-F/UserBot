import { EmbedBuilder } from 'discord.js'
import type { Message } from 'discord.js'
import { formatCodeBlockContent } from '../../shared/format_code_block_content.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { describeReportCount } from './describe_report_count.ts'
import type { ReportReporter } from './message_report_repository.ts'

const CONTENT_MAX_LENGTH = 3900

/** Embed du salon de signalements, entièrement recalculé à partir du message et des signaleurs. */
export function buildReportEmbed(
	message: Message,
	reporters: readonly ReportReporter[],
): EmbedBuilder {
	const embed = new EmbedBuilder()
		.setColor(describeReportCount(reporters.length).color)
		.setDescription(
			`**Contenu du message**\n\`\`\`\n${formatCodeBlockContent(message.content, CONTENT_MAX_LENGTH)}\n\`\`\``,
		)
		.setAuthor({
			name: 'Nouveau signalement',
			iconURL: message.author.displayAvatarURL(),
		})
		.addFields(
			{ name: 'Auteur', value: message.author.toString(), inline: true },
			{ name: 'Salon', value: message.channel.toString(), inline: true },
			{
				name: 'Message',
				value: `[Posté le ${formatDiscordTimestamp(message.createdAt)}](${message.url})`,
				inline: true,
			},
			{ name: 'ID du message', value: message.id },
		)
	reporters.forEach((reporter, index) => {
		embed.addFields({
			name: describeReportCount(index + 1).fieldName,
			value: `Signalement de <@${reporter.userId}> (ID : ${reporter.userId}) le ${formatDiscordTimestamp(reporter.reportedAt)}`,
		})
	})
	return embed
}
