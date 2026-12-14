import { AttachmentBuilder, EmbedBuilder } from 'discord.js'
import type { Message, MessageEditOptions } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import type { SpamDecisionOutcome } from './spam_decision_outcome.ts'

/**
 * Nouveau contenu du rapport après décision : décision ajoutée, boutons retirés. Les images de la
 * galerie sont rechargées puis renvoyées, car retirer les pièces jointes de l'ancien message les
 * ferait disparaître. Un ancien rapport (une seule image, parfois en simple pièce jointe) reste géré.
 */
export async function buildSpamDecisionMessage(
	reportMessage: Message,
	outcome: Readonly<SpamDecisionOutcome>,
	decidedBy: { readonly tag: string; readonly avatarUrl: string },
): Promise<MessageEditOptions> {
	const [first, ...others] = reportMessage.embeds
	const embed = new EmbedBuilder(first?.data)
		.setColor(outcome.color)
		.addFields({ name: 'Décision modération', value: outcome.text, inline: false })
		.setFooter({ text: `Décision prise par ${decidedBy.tag}`, iconURL: decidedBy.avatarUrl })

	const imageUrls = [
		first?.image?.url ?? reportMessage.attachments.first()?.url,
		...others.map((other) => other.image?.url),
	]
	const buffers = await Promise.all(
		imageUrls.map(async (url) => (url ? await downloadBuffer(url).catch(() => null) : null)),
	)

	const embeds: EmbedBuilder[] = []
	const files: AttachmentBuilder[] = []
	for (const [index, buffer] of buffers.entries()) {
		const target = index === 0 ? embed : new EmbedBuilder(others[index - 1]?.data)
		if (buffer === null) {
			// Sans image, une vignette de galerie n'a plus rien à montrer.
			if (index === 0) {
				embeds.push(embed.setImage(null))
			}
			continue
		}
		const name = `spam-decision-${index + 1}.png`
		files.push(new AttachmentBuilder(buffer, { name }))
		embeds.push(target.setImage(`attachment://${name}`))
	}

	return { embeds, components: [], attachments: [], files }
}
