import { bagOverlapScore } from './bag_overlap_score.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Au moins une pièce jointe strictement identique (même hash SHA-256). */
export function sharedExactAttachmentMatch(a: SpamPayload, b: SpamPayload): SpamMatch {
	const exactScore = bagOverlapScore(a.attachmentExactHashes, b.attachmentExactHashes)

	if (exactScore > 0) {
		return { match: true, score: exactScore, reason: 'same_attachment_hash' }
	}

	return { match: false, score: 0, reason: 'no_shared_attachment_hash' }
}
