import { isLowSignalSpamText } from './is_low_signal_spam_text.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Images des deux côtés avec un texte faible ou aléatoire. */
export function mediaBurstMatch(a: SpamPayload, b: SpamPayload): SpamMatch {
	if (!a.hasImageAttachments || !b.hasImageAttachments) {
		return { match: false, score: 0, reason: 'not_media_burst' }
	}

	if (!isLowSignalSpamText(a.text) || !isLowSignalSpamText(b.text)) {
		return { match: false, score: 0, reason: 'media_with_meaningful_text' }
	}

	return {
		match: true,
		score: SPAM_THRESHOLDS.mediaBurstScore,
		reason: a.text || b.text ? 'image_burst_random_text' : 'image_burst_empty_text',
	}
}
