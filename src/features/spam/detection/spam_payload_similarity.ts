import { attachmentAlbumOverlapMatch } from './attachment_album_overlap_match.ts'
import { mediaBurstMatch } from './media_burst_match.ts'
import { multiImageAlbumBurstMatch } from './multi_image_album_burst_match.ts'
import { sharedExactAttachmentMatch } from './shared_exact_attachment_match.ts'
import type { SpamMatch } from './spam_match.ts'
import type { SpamPayload } from './spam_payload.ts'
import { spamTextSimilarity } from './spam_text_similarity.ts'
import { visualAlbumOverlapMatch } from './visual_album_overlap_match.ts'
import { visualImageMatch } from './visual_image_match.ts'

/** Remplace le code de détection quand les deux textes diffèrent (même média, texte aléatoire). */
function withRandomTextReason(
	match: SpamMatch,
	a: SpamPayload,
	b: SpamPayload,
	reason: string,
): SpamMatch {
	return a.text && b.text && a.text !== b.text ? { ...match, reason } : match
}

/**
 * Cascade de 8 règles, de la plus sûre à la plus permissive. L'ordre compte : le texte passe
 * avant les médias pour qu'un même texte avec une fin aléatoire soit reconnu comme tel.
 */
export function spamPayloadSimilarity(a: SpamPayload, b: SpamPayload): SpamMatch {
	// 1. Texte identique, similaire, ou même texte avec fin aléatoire.
	if (a.text && b.text) {
		const textSimilarity = spamTextSimilarity(a.text, b.text)
		if (textSimilarity.match) {
			return textSimilarity
		}
	}

	// 2. Même groupe exact de pièces jointes.
	if (
		a.attachmentSignature &&
		b.attachmentSignature &&
		a.attachmentSignature === b.attachmentSignature
	) {
		const reason =
			a.text && b.text && a.text !== b.text
				? 'same_attachments_random_text'
				: 'same_attachments'
		return { match: true, score: 1, reason }
	}

	// 3. Même album via recouvrement de hashes ou de métadonnées.
	const albumOverlap = attachmentAlbumOverlapMatch(a, b)
	if (albumOverlap.match) {
		return albumOverlap
	}

	// 4. Même album visuellement similaire.
	const visualAlbum = visualAlbumOverlapMatch(a, b)
	if (visualAlbum.match) {
		return visualAlbum
	}

	// 5. Au moins une pièce jointe identique.
	const sharedExact = sharedExactAttachmentMatch(a, b)
	if (sharedExact.match) {
		return withRandomTextReason(sharedExact, a, b, 'same_attachment_hash_random_text')
	}

	// 6. Une image visuellement similaire.
	const visualImage = visualImageMatch(a, b)
	if (visualImage.match) {
		return withRandomTextReason(visualImage, a, b, 'similar_image_random_text')
	}

	// 7. Plusieurs images avec un texte faible ou aléatoire.
	const albumBurst = multiImageAlbumBurstMatch(a, b)
	if (albumBurst.match) {
		return albumBurst
	}

	// 8. Image(s) avec un texte faible ou aléatoire.
	const mediaBurst = mediaBurstMatch(a, b)
	if (mediaBurst.match) {
		return mediaBurst
	}

	return { match: false, score: 0, reason: 'different_payload' }
}
