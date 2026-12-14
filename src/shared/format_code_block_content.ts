const EMPTY_CONTENT = '[Aucun contenu texte]'
const TRUNCATION_MARK = ' [...]'

/**
 * Prépare un texte libre pour l'insérer dans un bloc de code Discord : neutralise les ```
 * et tronque pour tenir dans `maxLength` caractères (1024 = valeur d'un champ d'embed).
 */
export function formatCodeBlockContent(text: string | null, maxLength = 1012): string {
	if (text === null || text.trim() === '') {
		return EMPTY_CONTENT
	}
	const escaped = text.replaceAll('```', '\\`\\`\\`')
	if (escaped.length <= maxLength) {
		return escaped
	}
	return `${escaped.slice(0, maxLength - TRUNCATION_MARK.length)}${TRUNCATION_MARK}`
}
