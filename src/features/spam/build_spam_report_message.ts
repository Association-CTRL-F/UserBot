import { EmbedBuilder, userMention } from 'discord.js'
import type { AttachmentBuilder, GuildMember, MessageCreateOptions } from 'discord.js'
import type { CrossChannelSpamDetection } from './detection/detect_cross_channel_spam.ts'
import { buildSpamActionRow } from './build_spam_action_row.ts'
import { describeSpamReasons } from './describe_spam_reasons.ts'
import type { SpamSanctionResult } from './spam_sanction_result.ts'

type SpamReportMessageInput = {
	readonly member: GuildMember
	readonly reportId: string
	/** Contenu du dernier message du spam, affiché en aperçu. */
	readonly content: string
	readonly detection: CrossChannelSpamDetection
	readonly deletedCount: number
	readonly sanction: SpamSanctionResult
	readonly attachmentLabels: readonly string[]
	/** Images affichées en galerie dans le rapport (4 au plus). */
	readonly galleryImages: readonly AttachmentBuilder[]
	/** Nombre d'images supplémentaires, postées dans un fil ouvert sur le rapport. */
	readonly extraImageCount: number
	/** Nombre d'images différentes qui n'ont pas pu être jointes. */
	readonly droppedImageCount: number
}

const PREVIEW_MAX_CHARS = 1500

function images(count: number): string {
	return `${count} image${count > 1 ? 's' : ''}`
}

function describeImageNotes(extraCount: number, droppedCount: number): string[] {
	return [
		...(extraCount > 0 ? [`+ ${images(extraCount)} dans le fil`] : []),
		...(droppedCount > 0
			? [
					`⚠️ ${images(droppedCount)} non jointe${droppedCount > 1 ? 's' : ''} (limite d'envoi atteinte)`,
				]
			: []),
	]
}

function buildPreview(content: string): string {
	if (!content.trim()) {
		return '[Aucun contenu texte]'
	}
	const escaped = content.replace(/```/g, '\\`\\`\\`')
	return escaped.length <= PREVIEW_MAX_CHARS
		? escaped
		: `${escaped.slice(0, PREVIEW_MAX_CHARS - 6)} [...]`
}

/** Message de rapport posté dans le salon de signalement, avec les boutons de décision. */
export function buildSpamReportMessage(
	input: Readonly<SpamReportMessageInput>,
): MessageCreateOptions {
	const { member, detection, sanction, galleryImages } = input
	const galleryUrl = `https://discord.com/users/${member.id}`
	const embed = new EmbedBuilder()
		.setColor('#FF3200')
		.setTitle('Spam cross-salons détecté')
		.setURL(galleryUrl)
		.setAuthor({
			name: `${member.displayName} (ID : ${member.id})`,
			iconURL: member.user.displayAvatarURL(),
		})
		.setDescription(`\`\`\`\n${buildPreview(input.content)}\n\`\`\``)
		.addFields(
			{
				name: 'Utilisateur',
				value: `${userMention(member.id)} (ID : ${member.id})`,
				inline: true,
			},
			{ name: 'Messages supprimés', value: String(input.deletedCount), inline: true },
			{
				name: 'Salons concernés',
				value: detection.channelIds.map((channelId) => `<#${channelId}>`).join(', '),
				inline: false,
			},
			{
				name: 'Sanction automatique',
				value: sanction.ok ? sanction.label : `Échec : ${sanction.error}`,
				inline: false,
			},
			{
				name: 'Détection',
				value: [
					`Similarité : ${(detection.minScore * 100).toFixed(0)} %`,
					`Motifs : ${describeSpamReasons(detection.reasons)}`,
				].join('\n'),
				inline: false,
			},
		)
		.setFooter({ text: 'Choisissez une action ci-dessous' })
		.setTimestamp(new Date())

	if (input.attachmentLabels.length > 0) {
		const value = [
			...input.attachmentLabels,
			...describeImageNotes(input.extraImageCount, input.droppedImageCount),
		].join('\n')
		embed.addFields({
			name: 'Pièces jointes',
			value: value.length > 1024 ? `${value.slice(0, 1020)} ...` : value,
			inline: false,
		})
	}

	const galleryEmbeds = galleryImages.map((image, index) => {
		const imageUrl = `attachment://${image.name ?? ''}`
		return index === 0
			? embed.setImage(imageUrl)
			: new EmbedBuilder().setURL(galleryUrl).setImage(imageUrl)
	})

	return {
		embeds: galleryEmbeds.length > 0 ? galleryEmbeds : [embed],
		components: [buildSpamActionRow(input.reportId)],
		files: [...galleryImages],
	}
}
