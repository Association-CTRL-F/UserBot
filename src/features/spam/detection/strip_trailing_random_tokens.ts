import { isLikelyRandomToken } from './is_likely_random_token.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'

/** Retire jusqu'à quelques mots aléatoires en fin de texte. */
export function stripTrailingRandomTokens(text: string): string {
	const tokens = text.split(' ')
	let removed = 0

	while (tokens.length > 1 && removed < SPAM_THRESHOLDS.randomSuffixMaxTokens) {
		const last = tokens.at(-1)
		if (last === undefined || !isLikelyRandomToken(last)) {
			break
		}
		tokens.pop()
		removed += 1
	}

	return tokens.join(' ').trim()
}
