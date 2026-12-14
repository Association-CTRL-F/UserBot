import { isLowSignalSpamText } from './is_low_signal_spam_text.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Albums de même taille avec un texte faible ou aléatoire des deux côtés. */
export function multiImageAlbumBurstMatch(a: SpamPayload, b: SpamPayload): SpamMatch {
	if (
		a.imageAttachmentCount < SPAM_THRESHOLDS.albumMinImages ||
		b.imageAttachmentCount < SPAM_THRESHOLDS.albumMinImages ||
		a.imageAttachmentCount !== b.imageAttachmentCount
	) {
		return { match: false, score: 0, reason: 'not_same_album_shape' }
	}

	if (!isLowSignalSpamText(a.text) || !isLowSignalSpamText(b.text)) {
		return { match: false, score: 0, reason: 'album_with_meaningful_text' }
	}

	return {
		match: true,
		score: SPAM_THRESHOLDS.albumBurstScore,
		reason: a.text || b.text ? 'multi_image_album_random_text' : 'multi_image_album_empty_text',
	}
}
