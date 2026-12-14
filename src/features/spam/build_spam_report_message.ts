import { EmbedBuilder, userMention } from 'discord.js'
import type { AttachmentBuilder, GuildMember, MessageCreateOptions } from 'discord.js'
import type { CrossChannelSpamDetection } from './detection/detect_cross_channel_spam.ts'
import { SPAM_THRESHOLDS } from './detection/spam_thresholds.ts'
import { buildSpamActionRow } from './build_spam_action_row.ts'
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
	readonly embedImage: AttachmentBuilder | null
}

const PREVIEW_MAX_CHARS = 1500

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
	const { member, detection, sanction, embedImage } = input
	const minutes = SPAM_THRESHOLDS.windowMs / 60_000
	const embed = new EmbedBuilder()
		.setColor('#FF3200')
		.setTitle('Spam cross-salons détecté')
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
				name: 'Critère',
				value: [
					`${SPAM_THRESHOLDS.minMessages} messages similaires dans ${SPAM_THRESHOLDS.minChannels} salons différents en moins de ${minutes} minutes`,
					`Similarité : ${(detection.minScore * 100).toFixed(0)} %`,
					`Détection code : ${detection.reasons.join(', ') || 'similarité'}`,
				].join('\n'),
				inline: false,
			},
		)
		.setFooter({ text: 'Choisissez une action ci-dessous' })
		.setTimestamp(new Date())

	if (input.attachmentLabels.length > 0) {
		const value = input.attachmentLabels.join('\n')
		embed.addFields({
			name: 'Pièces jointes',
			value: value.length > 1024 ? `${value.slice(0, 1020)} ...` : value,
			inline: false,
		})
	}

	if (embedImage) {
		embed.setImage(`attachment://${embedImage.name ?? ''}`)
	}

	return {
		embeds: [embed],
		components: [buildSpamActionRow(input.reportId)],
		files: embedImage ? [embedImage] : [],
	}
}
