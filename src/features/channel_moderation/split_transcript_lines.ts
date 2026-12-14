const TRUNCATION_MARK = ' [...]'

/** Regroupe des lignes en blocs de `maxLength` caractères au plus (une ligne trop longue est tronquée). */
export function splitTranscriptLines(lines: readonly string[], maxLength: number): string[] {
	const chunks: string[] = []
	let current = ''
	for (const rawLine of lines) {
		const line =
			rawLine.length > maxLength
				? `${rawLine.slice(0, maxLength - TRUNCATION_MARK.length)}${TRUNCATION_MARK}`
				: rawLine
		const candidate = current === '' ? line : `${current}\n${line}`
		if (candidate.length > maxLength) {
			chunks.push(current)
			current = line
		} else {
			current = candidate
		}
	}
	if (current !== '') {
		chunks.push(current)
	}
	return chunks
}
