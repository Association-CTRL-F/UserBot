function countNgrams(chars: readonly string[], size: number): Map<string, number> {
	const ngrams = new Map<string, number>()

	for (let index = 0; index <= chars.length - size; index += 1) {
		const ngram = chars.slice(index, index + size).join('')
		ngrams.set(ngram, (ngrams.get(ngram) ?? 0) + 1)
	}

	return ngrams
}

function sumCounts(ngrams: ReadonlyMap<string, number>): number {
	let total = 0
	for (const count of ngrams.values()) {
		total += count
	}
	return total
}

/** Coefficient de Dice sur les n-grammes de caractères (trigrammes par défaut). */
export function ngramSimilarity(a: string, b: string, size = 3): number {
	if (a === b) {
		return 1
	}

	const charsA = Array.from(a)
	const charsB = Array.from(b)

	if (charsA.length < size || charsB.length < size) {
		return 0
	}

	const ngramsA = countNgrams(charsA, size)
	const ngramsB = countNgrams(charsB, size)

	let intersection = 0
	for (const [ngram, countA] of ngramsA) {
		intersection += Math.min(countA, ngramsB.get(ngram) ?? 0)
	}

	const total = sumCounts(ngramsA) + sumCounts(ngramsB)

	return total === 0 ? 0 : (2 * intersection) / total
}
