export function commonPrefixLength(a: string, b: string): number {
	const minLength = Math.min(a.length, b.length)

	let index = 0
	while (index < minLength && a[index] === b[index]) {
		index += 1
	}

	return index
}
