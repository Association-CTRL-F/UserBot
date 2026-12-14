import { hammingDistance } from './hamming_distance.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Même album visuellement : appariement glouton des empreintes de chaque image. */
export function visualAlbumOverlapMatch(a: SpamPayload, b: SpamPayload): SpamMatch {
	const visualHashesA = a.imageVisualHashes
	const visualHashesB = b.imageVisualHashes

	const minSize = Math.min(visualHashesA.length, visualHashesB.length)

	if (minSize < SPAM_THRESHOLDS.albumMinImages) {
		return { match: false, score: 0, reason: 'not_visual_album' }
	}

	let matches = 0
	const usedB = new Set<number>()

	for (const visualHashA of visualHashesA) {
		let bestIndex = -1
		let bestDistance = Number.POSITIVE_INFINITY

		for (const [index, visualHashB] of visualHashesB.entries()) {
			if (usedB.has(index)) {
				continue
			}

			const distance = hammingDistance(visualHashA, visualHashB)

			if (distance < bestDistance) {
				bestDistance = distance
				bestIndex = index
			}
		}

		if (bestIndex !== -1 && bestDistance <= SPAM_THRESHOLDS.imageVisualHashMaxDistance) {
			usedB.add(bestIndex)
			matches += 1
		}
	}

	const score = matches / minSize

	if (score >= SPAM_THRESHOLDS.attachmentOverlap) {
		return {
			match: true,
			score,
			reason: a.text !== b.text ? 'similar_image_album_random_text' : 'similar_image_album',
		}
	}

	return { match: false, score, reason: 'different_visual_album' }
}
