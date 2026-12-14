import { hammingDistance } from './hamming_distance.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Au moins une image visuellement proche (distance de Hamming des empreintes moyennes). */
export function visualImageMatch(a: SpamPayload, b: SpamPayload): SpamMatch {
	for (const visualHashA of a.imageVisualHashes) {
		for (const visualHashB of b.imageVisualHashes) {
			const distance = hammingDistance(visualHashA, visualHashB)

			if (distance <= SPAM_THRESHOLDS.imageVisualHashMaxDistance) {
				return {
					match: true,
					score: 1 - distance / visualHashA.length,
					reason: 'similar_image_visual_hash',
				}
			}
		}
	}

	return { match: false, score: 0, reason: 'different_images' }
}
