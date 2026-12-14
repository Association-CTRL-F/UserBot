import type { GuildMember, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { deleteMessageAsBot } from '../../shared/delete_message_as_bot.ts'
import { applySpamSanction } from './apply_spam_sanction.ts'
import { buildSpamReportAssets } from './build_spam_report_assets.ts'
import { buildSpamReportMessage } from './build_spam_report_message.ts'
import type { CrossChannelSpamDetection } from './detection/detect_cross_channel_spam.ts'
import { fetchSpamMessages } from './fetch_spam_messages.ts'
import { postSpamReportExtraImages } from './post_spam_report_extra_images.ts'
import { SpamReportRepository } from './spam_report_repository.ts'

/**
 * Traite un spam détecté : copie des pièces jointes, suppression des messages, sanction
 * automatique, puis rapport avec boutons dans le salon de signalement et enregistrement en base.
 */
export async function reportCrossChannelSpam(
	message: Message<true>,
	member: GuildMember,
	detection: CrossChannelSpamDetection,
	context: AppContext,
): Promise<void> {
	const messages = await fetchSpamMessages(message.guild, detection.entries, message)
	// Les pièces jointes doivent être copiées avant la suppression des messages.
	const assets = await buildSpamReportAssets(messages)

	let deletedCount = 0
	for (const spamMessage of messages) {
		try {
			if (await deleteMessageAsBot(spamMessage, context.caches)) {
				deletedCount += 1
			}
		} catch (error) {
			context.logger.warn(
				{ error, messageId: spamMessage.id },
				'Suppression d’un message de spam impossible',
			)
		}
	}

	const sanction = await applySpamSanction(member, context)

	const reportChannelId = context.config.current.guild.channels.REPORT_CHANNEL_ID
	const reportChannel =
		reportChannelId === null ? undefined : message.guild.channels.cache.get(reportChannelId)
	if (!reportChannel?.isTextBased()) {
		context.logger.warn(
			{ userId: member.id },
			'Salon de signalement introuvable : spam non signalé',
		)
		return
	}

	const reportId = `${member.id}-${Date.now()}`
	const reportMessage = await reportChannel.send(
		buildSpamReportMessage({
			member,
			reportId,
			content: message.content,
			detection,
			deletedCount,
			sanction,
			attachmentLabels: assets.attachmentLabels,
			galleryImages: assets.galleryImages,
			extraImageCount: assets.extraImages.length,
			droppedImageCount: assets.droppedImageCount,
		}),
	)

	try {
		await new SpamReportRepository(context.db.userbot).create({
			reportId,
			guildId: message.guildId,
			userId: member.id,
			reportMessageId: reportMessage.id,
			sanctionType: sanction.type,
			score: detection.minScore,
			explanation: {
				reasons: [...detection.reasons],
				matchedChannelIds: [...detection.channelIds],
				messageCount: detection.entries.length,
			},
		})
	} catch (error) {
		context.logger.error(
			{ error, reportId, reportMessageId: reportMessage.id },
			'Enregistrement du signalement de spam impossible : ses boutons ne fonctionneront pas',
		)
	}

	// Après l'enregistrement : les boutons du rapport fonctionnent sans attendre les envois.
	await postSpamReportExtraImages(reportMessage, assets.extraImages, member.displayName, context)
}
