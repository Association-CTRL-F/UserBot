import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamHistoryEntry } from './spam_history_entry.ts'
import { spamPayloadSimilarity } from './spam_payload_similarity.ts'

export type SimilarSpamEntry = SpamHistoryEntry & {
	readonly similarityScore: number
	readonly similarityReason: string
}

export type CrossChannelSpamDetection = {
	/** Messages similaires au dernier, dernier message inclus. */
	readonly entries: readonly SimilarSpamEntry[]
	readonly channelIds: readonly string[]
	readonly minScore: number
	readonly reasons: readonly string[]
}

export type SpamDetectionOutcome = {
	/** Historique à conserver : complet sans détection, purgé des messages similaires sinon. */
	readonly history: readonly SpamHistoryEntry[]
	readonly detection: CrossChannelSpamDetection | null
}

/**
 * Ajoute `current` à l'historique du membre (fenêtre glissante, taille bornée) et cherche
 * au moins `minMessages` messages similaires répartis sur `minChannels` salons.
 * Un message modifié remplace sa version précédente : c'est le contenu actuel qui compte.
 */
export function detectCrossChannelSpam(
	previous: readonly SpamHistoryEntry[],
	current: SpamHistoryEntry,
): SpamDetectionOutcome {
	const now = current.createdTimestamp
	const history = previous
		.filter(
			(entry) =>
				entry.messageId !== current.messageId &&
				now - entry.createdTimestamp <= SPAM_THRESHOLDS.windowMs,
		)
		.concat(current)
		.slice(-SPAM_THRESHOLDS.trackLimit)

	const entries = history.flatMap((entry): SimilarSpamEntry[] => {
		const similarity = spamPayloadSimilarity(entry.payload, current.payload)
		return similarity.match && now - entry.createdTimestamp <= SPAM_THRESHOLDS.windowMs
			? [{ ...entry, similarityScore: similarity.score, similarityReason: similarity.reason }]
			: []
	})

	const channelIds = [...new Set(entries.map((entry) => entry.channelId))]

	if (
		entries.length < SPAM_THRESHOLDS.minMessages ||
		channelIds.length < SPAM_THRESHOLDS.minChannels
	) {
		return { history, detection: null }
	}

	return {
		history: history.filter(
			(entry) => !spamPayloadSimilarity(entry.payload, current.payload).match,
		),
		detection: {
			entries,
			channelIds,
			minScore: Math.min(...entries.map((entry) => entry.similarityScore)),
			reasons: [...new Set(entries.map((entry) => entry.similarityReason).filter(Boolean))],
		},
	}
}
