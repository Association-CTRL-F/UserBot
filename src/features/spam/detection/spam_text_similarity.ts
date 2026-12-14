import { commonPrefixLength } from './common_prefix_length.ts'
import { ngramSimilarity } from './ngram_similarity.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'
import { stripTrailingRandomTokens } from './strip_trailing_random_tokens.ts'
import { tailNoiseMatch } from './tail_noise_match.ts'
import { tokenContainmentScore } from './token_containment_score.ts'

function fuzzyReason(prefixMatch: boolean, tokenMatch: boolean, fuzzyMatch: boolean): string {
	if (prefixMatch) {
		return 'same_prefix'
	}
	if (tokenMatch) {
		return 'same_tokens'
	}
	return fuzzyMatch ? 'fuzzy_text' : 'different_text'
}

/** Compare deux textes déjà normalisés (identiques, suffixe aléatoire, préfixe, trigrammes, mots communs). */
export function spamTextSimilarity(a: string, b: string): SpamMatch {
	if (!a || !b) {
		return { match: false, score: 0, reason: 'empty_text' }
	}

	if (a === b) {
		return { match: true, score: 1, reason: 'exact_text' }
	}

	const strippedA = stripTrailingRandomTokens(a)
	const strippedB = stripTrailingRandomTokens(b)

	if (
		strippedA &&
		strippedA === strippedB &&
		strippedA.length >= SPAM_THRESHOLDS.randomStripMinChars &&
		strippedA.split(' ').length >= 2
	) {
		return { match: true, score: 1, reason: 'random_suffix' }
	}

	const tailMatch = tailNoiseMatch(a, b)
	if (tailMatch.match) {
		return tailMatch
	}

	const minLength = Math.min(a.length, b.length)

	if (minLength < SPAM_THRESHOLDS.fuzzyMinChars) {
		return { match: false, score: 0, reason: 'too_short_for_fuzzy' }
	}

	const prefixLength = commonPrefixLength(a, b)
	const prefixScore = prefixLength / minLength
	const ngramScore = ngramSimilarity(a, b)
	const tokenScore = tokenContainmentScore(a, b)

	const score = Math.max(prefixScore, ngramScore, tokenScore)

	const prefixMatch =
		prefixLength >= SPAM_THRESHOLDS.prefixMinChars &&
		prefixScore >= SPAM_THRESHOLDS.prefixSimilarity
	const fuzzyMatch = score >= SPAM_THRESHOLDS.similarity
	const tokenMatch = tokenScore >= SPAM_THRESHOLDS.tokenSimilarity

	return {
		match: prefixMatch || fuzzyMatch || tokenMatch,
		score,
		reason: fuzzyReason(prefixMatch, tokenMatch, fuzzyMatch),
	}
}
