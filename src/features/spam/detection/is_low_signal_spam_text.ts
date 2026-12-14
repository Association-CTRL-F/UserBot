import { isLikelyRandomToken } from './is_likely_random_token.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'

const PLACEHOLDER_TOKENS: readonly string[] = [
	'<url>',
	'<invite>',
	'<mention>',
	'<channel>',
	'<role>',
]

/** Un texte court, vide ou fait surtout de marqueurs et de mots aléatoires ne porte pas de signal. */
export function isLowSignalSpamText(text = ''): boolean {
	const normalized = text.trim()

	if (!normalized) {
		return true
	}

	const tokens = normalized.split(' ').filter(Boolean)

	if (tokens.length === 0) {
		return true
	}

	if (
		normalized.length <= SPAM_THRESHOLDS.lowSignalTextMaxChars &&
		tokens.length <= SPAM_THRESHOLDS.lowSignalTextMaxTokens
	) {
		return true
	}

	const weakTokens = tokens.filter((token) => {
		const clean = token.replace(/[^\p{L}\p{N}_<>_-]/gu, '')
		return (
			!clean ||
			clean.length <= 2 ||
			PLACEHOLDER_TOKENS.includes(clean) ||
			isLikelyRandomToken(clean)
		)
	})

	return weakTokens.length / tokens.length >= SPAM_THRESHOLDS.lowSignalRandomRatio
}
