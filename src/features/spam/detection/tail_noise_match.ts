import { SPAM_THRESHOLDS } from './spam_thresholds.ts'
import type { SpamMatch } from './spam_match.ts'

/** Débuts de texte obtenus en retirant 1 à N mots finals, si le début reste assez long et la fin assez courte. */
function tailVariants(text: string): Set<string> {
	const tokens = text.split(' ').filter(Boolean)
	const variants = new Set<string>()

	for (let removeCount = 1; removeCount <= SPAM_THRESHOLDS.tailNoiseMaxTokens; removeCount += 1) {
		if (tokens.length <= removeCount) {
			break
		}

		const coreTokens = tokens.slice(0, -removeCount)
		const core = coreTokens.join(' ').trim()
		const tail = tokens.slice(-removeCount).join(' ').trim()

		if (
			core &&
			tail &&
			core.length >= SPAM_THRESHOLDS.stableCoreMinChars &&
			coreTokens.length >= SPAM_THRESHOLDS.stableCoreMinTokens &&
			tail.length <= SPAM_THRESHOLDS.tailNoiseMaxChars
		) {
			variants.add(core)
		}
	}

	return variants
}

/** Même texte stable suivi d'une fin différente (bruit aléatoire). */
export function tailNoiseMatch(a: string, b: string): SpamMatch {
	const variantsB = tailVariants(b)

	for (const variantA of tailVariants(a)) {
		if (variantsB.has(variantA)) {
			return { match: true, score: 0.96, reason: 'same_text_random_tail' }
		}
	}

	return { match: false, score: 0, reason: 'different_tail_core' }
}
