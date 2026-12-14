import { TtlMap } from '../../core/cache/ttl_map.ts'
import type { MessageStep } from '../messages/message_step.ts'
import { buildSpamPayload } from './detection/build_spam_payload.ts'
import { createAttachmentAnalyzer } from './detection/create_attachment_analyzer.ts'
import { detectCrossChannelSpam } from './detection/detect_cross_channel_spam.ts'
import type { SpamHistoryEntry } from './detection/spam_history_entry.ts'
import { SPAM_THRESHOLDS } from './detection/spam_thresholds.ts'
import { isSpamImmune } from './is_spam_immune.ts'
import { reportCrossChannelSpam } from './report_cross_channel_spam.ts'

/**
 * Étape anti-spam du pipeline des messages : détecte un même message posté dans plusieurs
 * salons en peu de temps. L'historique et le cache d'analyse appartiennent à l'étape créée.
 * Renvoie `stop` quand un spam a été détecté (messages supprimés), `continue` sinon.
 */
export function createSpamMessageStep(): MessageStep {
	const analyzer = createAttachmentAnalyzer()
	// Un historique n'a de sens que pendant la fenêtre de détection : même durée de vie.
	const histories = new TtlMap<string, readonly SpamHistoryEntry[]>()

	return {
		name: 'spam',
		run: async (message, context) => {
			const { member } = message
			const hasContent = message.content.trim() !== '' || message.attachments.size > 0
			if (!hasContent || isSpamImmune(member, context.config.current.guild.roles)) {
				return 'continue'
			}

			const analyses = await Promise.all(
				[...message.attachments.values()].map((attachment) => analyzer.analyze(attachment)),
			)
			const current: SpamHistoryEntry = {
				messageId: message.id,
				channelId: message.channelId,
				createdTimestamp: message.createdTimestamp,
				payload: buildSpamPayload(message.content, analyses),
			}

			// Aucune attente entre la lecture et l'écriture de l'historique : pas de course entre messages.
			const key = `${message.guildId}-${message.author.id}`
			const outcome = detectCrossChannelSpam(histories.get(key) ?? [], current)
			histories.set(key, outcome.history, SPAM_THRESHOLDS.windowMs)

			if (outcome.detection === null || member === null) {
				return 'continue'
			}
			await reportCrossChannelSpam(message, member, outcome.detection, context)
			return 'stop'
		},
	}
}
