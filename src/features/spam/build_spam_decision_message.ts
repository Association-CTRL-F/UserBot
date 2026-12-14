import { AttachmentBuilder, EmbedBuilder } from 'discord.js'
import type { Message, MessageEditOptions } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import type { SpamDecisionOutcome } from './spam_decision_outcome.ts'

const IMAGE_FILE_NAME = 'spam-report-image.png'

/**
 * Nouveau contenu du rapport après décision : décision ajoutée, boutons retirés. L'image du rapport
 * est rechargée car retirer les pièces jointes de l'ancien message la ferait disparaître.
 */
export async function buildSpamDecisionMessage(
	reportMessage: Message,
	outcome: Readonly<SpamDecisionOutcome>,
	decidedBy: { readonly tag: string; readonly avatarUrl: string },
): Promise<MessageEditOptions> {
	const embed = new EmbedBuilder(reportMessage.embeds[0]?.data)
		.setColor(outcome.color)
		.addFields({ name: 'Décision modération', value: outcome.text, inline: false })
		.setFooter({ text: `Décision prise par ${decidedBy.tag}`, iconURL: decidedBy.avatarUrl })

	const imageUrl = reportMessage.embeds[0]?.image?.url ?? reportMessage.attachments.first()?.url
	const buffer = imageUrl ? await downloadBuffer(imageUrl).catch(() => null) : null

	if (!buffer) {
		return { embeds: [embed], components: [], attachments: [] }
	}

	embed.setImage(`attachment://${IMAGE_FILE_NAME}`)
	return {
		embeds: [embed],
		components: [],
		attachments: [],
		files: [new AttachmentBuilder(buffer, { name: IMAGE_FILE_NAME })],
	}
}
