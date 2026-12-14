function countValues(values: readonly string[]): Map<string, number> {
	const counts = new Map<string, number>()
	for (const value of values) {
		if (value) {
			counts.set(value, (counts.get(value) ?? 0) + 1)
		}
	}
	return counts
}

function sumCounts(counts: ReadonlyMap<string, number>): number {
	let total = 0
	for (const count of counts.values()) {
		total += count
	}
	return total
}

/** Part des éléments du plus petit multi-ensemble retrouvés dans l'autre. */
export function bagOverlapScore(valuesA: readonly string[], valuesB: readonly string[]): number {
	const mapA = countValues(valuesA)
	const mapB = countValues(valuesB)

	const minSize = Math.min(sumCounts(mapA), sumCounts(mapB))

	if (!minSize) {
		return 0
	}

	let common = 0
	for (const [value, countA] of mapA) {
		common += Math.min(countA, mapB.get(value) ?? 0)
	}

	return common / minSize
}
