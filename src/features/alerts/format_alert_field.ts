const TRUNCATION_SUFFIX = ' [...]'

/** Texte tronqué à `maxLength` caractères, échappé et placé dans un bloc de code Discord. */
export function formatAlertField(text: string, maxLength: number): string {
	const truncated =
		text.length <= maxLength ? text : `${text.slice(0, maxLength)}${TRUNCATION_SUFFIX}`
	return `\`\`\`\n${truncated.replaceAll('```', '\\`\\`\\`')}\`\`\``
}
