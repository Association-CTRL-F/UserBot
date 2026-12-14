import { bagOverlapScore } from './bag_overlap_score.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Même album d'images, par recouvrement des hashes exacts ou, à défaut, des métadonnées. */
export function attachmentAlbumOverlapMatch(a: SpamPayload, b: SpamPayload): SpamMatch {
	const minImages = Math.min(a.imageAttachmentCount, b.imageAttachmentCount)

	if (minImages < SPAM_THRESHOLDS.albumMinImages) {
		return { match: false, score: 0, reason: 'not_album' }
	}

	const exactScore = bagOverlapScore(a.attachmentExactHashes, b.attachmentExactHashes)

	if (exactScore >= SPAM_THRESHOLDS.attachmentOverlap) {
		return {
			match: true,
			score: exactScore,
			reason: a.text !== b.text ? 'same_image_album_random_text' : 'same_image_album',
		}
	}

	const metaScore = bagOverlapScore(a.attachmentMetaFingerprints, b.attachmentMetaFingerprints)

	if (
		a.imageAttachmentCount === b.imageAttachmentCount &&
		metaScore >= SPAM_THRESHOLDS.attachmentOverlap
	) {
		return {
			match: true,
			score: Math.min(metaScore, SPAM_THRESHOLDS.albumMetadataMaxScore),
			reason: a.text !== b.text ? 'same_album_metadata_random_text' : 'same_album_metadata',
		}
	}

	return { match: false, score: 0, reason: 'different_album' }
}
