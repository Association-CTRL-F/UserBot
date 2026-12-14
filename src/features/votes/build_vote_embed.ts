import { EmbedBuilder } from 'discord.js'
import type { GuildMember, User } from 'discord.js'
import { formatCodeBlockContent } from '../../shared/format_code_block_content.ts'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import { PROPOSITION_FIELD_NAME } from './is_vote_message.ts'

export type VoteEmbedInput = {
	readonly proposition: string
	readonly user: User
	readonly member: GuildMember | null
	readonly description: string | null
	readonly timezone: string
	readonly createdAt: Date
	/** Renseigné pour une modification : titre « (modifié) » et ligne « Modifié le ». */
	readonly editedAt: Date | null
}

function formatDate(date: Date, timezone: string): string {
	return new Intl.DateTimeFormat('fr-FR', {
		timeZone: timezone,
		year: 'numeric',
		month: 'long',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	}).format(date)
}

export function buildVoteEmbed(input: Readonly<VoteEmbedInput>): EmbedBuilder {
	const embed = new EmbedBuilder()
		.setColor(0x00ff00)
		.setTitle(input.editedAt === null ? 'Nouveau vote' : 'Nouveau vote (modifié)')
		.setAuthor({
			name: formatDisplayNameAndId(input.user, input.member),
			iconURL: input.user.displayAvatarURL(),
		})
		.addFields({
			name: PROPOSITION_FIELD_NAME,
			value: `\`\`\`${formatCodeBlockContent(input.proposition)}\`\`\``,
		})
	if (input.description !== null) {
		embed.setDescription(input.description)
	}
	const footerLines = [`Vote posté le ${formatDate(input.createdAt, input.timezone)}`]
	if (input.editedAt !== null) {
		footerLines.push(`Modifié le ${formatDate(input.editedAt, input.timezone)}`)
	}
	return embed.setFooter({ text: footerLines.join('\n') })
}
