import { EmbedBuilder } from 'discord.js'
import type { Message } from 'discord.js'

const EMBED_COLOR = 0x2f3136
const DESCRIPTION_MAX_LENGTH = 4096
const MAX_ATTACHMENT_FIELDS = 10
const IMAGE_FILE = /\.(png|jpe?g|gif|webp)$/i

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

function displayNameWithId(message: Message): string {
	const name = message.member?.displayName ?? message.author.username
	return `${name} (ID : ${message.author.id})`
}

/** Sépare « photo.final.png » en nom (« photo.final ») et extension (« png »). */
function splitFileName(fileName: string): { name: string; type: string } {
	const parts = fileName.split('.')
	const type = parts.length > 1 ? (parts.pop() ?? '') : ''
	return { name: parts.join('.'), type }
}

/** Embed de citation de `quoted`, demandée par `citing`. */
export function buildQuoteEmbed(
	quoted: Message,
	citing: Message<true>,
	timezone: string,
): EmbedBuilder {
	const embed = new EmbedBuilder()
		.setColor(EMBED_COLOR)
		.setAuthor({ name: displayNameWithId(quoted), iconURL: quoted.author.displayAvatarURL() })

	const description = `${quoted.content}\n[Aller au message](${quoted.url}) - ${quoted.channel.toString()}`
	if (description.length > DESCRIPTION_MAX_LENGTH) {
		embed
			.setDescription(quoted.content.slice(0, DESCRIPTION_MAX_LENGTH))
			.addFields(
				{ name: 'Message', value: `[Aller au message](${quoted.url})`, inline: true },
				{ name: 'Salon', value: quoted.channel.toString(), inline: true },
			)
	} else {
		embed.setDescription(description)
	}

	const footerLines = [`Message posté le ${formatDate(quoted.createdAt, timezone)}`]
	if (quoted.editedAt !== null) {
		footerLines.push(`Modifié le ${formatDate(quoted.editedAt, timezone)}`)
	}
	let footerIconUrl: string | undefined
	if (citing.author.id !== quoted.author.id) {
		footerIconUrl = citing.author.displayAvatarURL()
		footerLines.push(
			`Cité par ${displayNameWithId(citing)} le ${formatDate(citing.createdAt, timezone)}`,
		)
	}
	embed.setFooter({ text: footerLines.join('\n'), iconURL: footerIconUrl })

	const attachments = [...quoted.attachments.values()]
	const [onlyAttachment] = attachments
	if (attachments.length === 1 && onlyAttachment && IMAGE_FILE.test(onlyAttachment.name)) {
		embed.setImage(onlyAttachment.url)
	} else {
		for (const attachment of attachments.slice(0, MAX_ATTACHMENT_FIELDS)) {
			const { name, type } = splitFileName(attachment.name)
			embed.addFields({
				name: `Fichier ${type}`.trim(),
				value: `[${name}](${attachment.url})`,
				inline: true,
			})
		}
	}
	return embed
}
