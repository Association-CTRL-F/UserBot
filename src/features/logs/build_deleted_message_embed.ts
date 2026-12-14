import { EmbedBuilder } from 'discord.js'
import type { Message, User } from 'discord.js'
import { formatCodeBlockContent } from '../../shared/format_code_block_content.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import { formatAttachmentSummary } from './format_attachment_summary.ts'

const COLOR_BY_MODERATOR = 0xfc5c5c
const COLOR_BY_AUTHOR = 0x00ff00
const CONTENT_MAX_LENGTH = 4000

type DeletedMessageEmbedInput = {
	readonly message: Message<true>
	/** Modérateur ayant supprimé le message ; `null` si c'est l'auteur. */
	readonly executor: User | null
	readonly embedImageName: string | null
	readonly listedFileNames: readonly string[]
}

/** Embed du log de suppression d'un message. Au plus 4 champs : la taille reste sous la limite. */
export function buildDeletedMessageEmbed(input: Readonly<DeletedMessageEmbedInput>): EmbedBuilder {
	const { message, executor } = input
	const embed = new EmbedBuilder()
		.setAuthor({
			name: formatDisplayNameAndId(message.author, message.member),
			iconURL: message.author.displayAvatarURL(),
		})
		.addFields(
			{ name: 'Auteur', value: message.author.toString(), inline: true },
			{ name: 'Salon', value: message.channel.toString(), inline: true },
			{ name: 'Posté le', value: formatDiscordTimestamp(message.createdAt), inline: true },
		)
		.setTimestamp(new Date())

	if (executor) {
		embed.setColor(COLOR_BY_MODERATOR).setFooter({
			iconURL: executor.displayAvatarURL(),
			text: `Message supprimé par ${executor.tag}`,
		})
	} else {
		embed
			.setColor(COLOR_BY_AUTHOR)
			.setFooter({ text: "Message supprimé par l'auteur du message" })
	}
	if (message.content !== '') {
		embed.setDescription(
			`\`\`\`\n${formatCodeBlockContent(message.content, CONTENT_MAX_LENGTH)}\n\`\`\``,
		)
	}
	if (input.embedImageName !== null) {
		embed.setImage(`attachment://${input.embedImageName}`)
	}
	if (input.listedFileNames.length > 0) {
		embed.addFields({
			name: 'Fichiers',
			value: formatAttachmentSummary(input.listedFileNames),
		})
	}
	return embed
}
