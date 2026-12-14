import { SPAM_THRESHOLDS } from './spam_thresholds.ts'

function significantTokens(text: string): Set<string> {
	return new Set(text.split(' ').filter((token) => token.length > 2))
}

/** Part des mots du plus petit texte retrouvés dans l'autre (0 s'il y a trop peu de mots). */
export function tokenContainmentScore(a: string, b: string): number {
	const tokensA = significantTokens(a)
	const tokensB = significantTokens(b)

	const minSize = Math.min(tokensA.size, tokensB.size)
	if (minSize < SPAM_THRESHOLDS.tokenMinMatches) {
		return 0
	}

	let common = 0
	for (const token of tokensA) {
		if (tokensB.has(token)) {
			common += 1
		}
	}

	return common / minSize
}
