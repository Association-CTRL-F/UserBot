/** Distance de Hamming entre deux empreintes de même longueur ; `Infinity` si elles sont incomparables. */
export function hammingDistance(a: string, b: string): number {
	if (a.length === 0 || a.length !== b.length) {
		return Number.POSITIVE_INFINITY
	}

	let distance = 0

	for (let index = 0; index < a.length; index += 1) {
		if (a[index] !== b[index]) {
			distance += 1
		}
	}

	return distance
}
