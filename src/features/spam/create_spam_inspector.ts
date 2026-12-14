import type { Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { TtlMap } from '../../core/cache/ttl_map.ts'
import { buildSpamPayload } from './detection/build_spam_payload.ts'
import { createAttachmentAnalyzer } from './detection/create_attachment_analyzer.ts'
import { detectCrossChannelSpam } from './detection/detect_cross_channel_spam.ts'
import type { SpamHistoryEntry } from './detection/spam_history_entry.ts'
import { SPAM_THRESHOLDS } from './detection/spam_thresholds.ts'
import { isSpamImmune } from './is_spam_immune.ts'
import { reportCrossChannelSpam } from './report_cross_channel_spam.ts'

export type SpamInspector = {
	/**
	 * Inscrit le contenu du message dans l'historique de son auteur et signale un spam
	 * cross-salons. `seenAt` : création du message, ou date de sa modification.
	 * Renvoie `true` quand un spam a été signalé (messages supprimés).
	 */
	readonly inspect: (
		message: Message<true>,
		context: AppContext,
		seenAt: number,
	) => Promise<boolean>
}

/**
 * Crée l'inspecteur anti-spam, avec l'historique des membres et le cache d'analyse des pièces
 * jointes. Une seule instance doit servir aux nouveaux messages et aux messages modifiés.
 */
export function createSpamInspector(): SpamInspector {
	const analyzer = createAttachmentAnalyzer()
	// Un historique n'a de sens que pendant la fenêtre de détection : même durée de vie.
	const histories = new TtlMap<string, readonly SpamHistoryEntry[]>()

	return {
		inspect: async (message, context, seenAt) => {
			const hasContent = message.content.trim() !== '' || message.attachments.size > 0
			if (!hasContent) {
				return false
			}
			const member =
				message.member ??
				(await message.guild.members.fetch(message.author.id).catch(() => null))
			if (isSpamImmune(member, context.config.current.guild.roles)) {
				return false
			}

			const analyses = await Promise.all(
				[...message.attachments.values()].map((attachment) => analyzer.analyze(attachment)),
			)
			const current: SpamHistoryEntry = {
				messageId: message.id,
				channelId: message.channelId,
				createdTimestamp: seenAt,
				payload: buildSpamPayload(message.content, analyses),
			}

			// Aucune attente entre la lecture et l'écriture de l'historique : pas de course entre messages.
			const key = `${message.guildId}-${message.author.id}`
			const outcome = detectCrossChannelSpam(histories.get(key) ?? [], current)
			histories.set(key, outcome.history, SPAM_THRESHOLDS.windowMs)

			if (outcome.detection === null || member === null) {
				return false
			}
			await reportCrossChannelSpam(message, member, outcome.detection, context)
			return true
		},
	}
}
