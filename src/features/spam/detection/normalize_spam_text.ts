/** Normalise un texte pour la comparaison : sans accents, liens et mentions remplacés par des marqueurs. */
export function normalizeSpamText(value = ''): string {
	return value
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replace(/\p{Cf}/gu, '')
		.toLowerCase()
		.replace(/https?:\/\/[^\s]+/gi, '<url>')
		.replace(/\bdiscord(?:\.gg|(?:app)?\.com\/invite)\/[a-z0-9-]+/gi, '<invite>')
		.replace(/\b(?:www\.)?[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?/gi, '<url>')
		.replace(/<@!?\d+>/g, '<mention>')
		.replace(/<#\d+>/g, '<channel>')
		.replace(/<@&\d+>/g, '<role>')
		.replace(/```/g, '')
		.replace(/[^\p{L}\p{N}\s<>_-]/gu, ' ')
		.replace(/\s+/g, ' ')
		.trim()
}
