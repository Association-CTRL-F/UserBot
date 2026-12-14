const FIELD_VALUE_MAX_LENGTH = 1024

function buildSuffix(remaining: number): string {
	return remaining > 0 ? `\n… et ${remaining} autre${remaining > 1 ? 's' : ''}` : ''
}

/** Liste de noms de fichiers pour un champ d'embed (1024 caractères), avec le reste résumé. */
export function formatAttachmentSummary(names: readonly string[]): string {
	const lines: string[] = []
	let length = 0
	for (const [index, name] of names.entries()) {
		const line = `- ${name}`
		const projected = length + (lines.length > 0 ? 1 : 0) + line.length
		const suffixAfter = buildSuffix(names.length - index - 1)
		if (projected + suffixAfter.length > FIELD_VALUE_MAX_LENGTH) {
			return `${lines.join('\n')}${buildSuffix(names.length - index)}`
		}
		length = projected
		lines.push(line)
	}
	return lines.join('\n')
}
