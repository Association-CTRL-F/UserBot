const DEFAULT_MAX_LENGTH = 2000

/**
 * Découpe un texte en morceaux d'au plus `maxLength` caractères (limite d'un message Discord).
 * La coupure se fait de préférence à un saut de ligne, sinon à un espace, sinon en pleine ligne.
 * Un texte vide ne donne aucun morceau.
 */
export function splitMessageText(text: string, maxLength = DEFAULT_MAX_LENGTH): string[] {
	const chunks: string[] = []
	let remaining = text
	while (remaining.trim() !== '') {
		if (remaining.length <= maxLength) {
			chunks.push(remaining)
			break
		}
		const window = remaining.slice(0, maxLength + 1)
		let cut = window.lastIndexOf('\n')
		if (cut <= 0) {
			cut = window.lastIndexOf(' ')
		}
		if (cut <= 0) {
			cut = maxLength
		}
		const chunk = remaining.slice(0, cut)
		if (chunk.trim() !== '') {
			chunks.push(chunk)
		}
		remaining = remaining.slice(cut).replace(/^[\n ]/, '')
	}
	return chunks
}
