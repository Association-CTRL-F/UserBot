/** Neutralise les accents graves d'un texte inséré dans un code inline Discord. */
export function escapeInlineCode(text: string): string {
	return text.replaceAll('`', 'ˋ')
}
