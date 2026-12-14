const PREVIEW_LENGTH = 100
const TRUNCATION_MARK = ' [...]'

/** Champ d'embed de la liste des commandes : nom et début du contenu (100 caractères au plus). */
export function formatCommandListField(
	name: string,
	content: string,
): { readonly name: string; readonly value: string } {
	const value =
		content.length <= PREVIEW_LENGTH
			? content
			: `${content.slice(0, PREVIEW_LENGTH)}${TRUNCATION_MARK}`
	return { name, value: value === '' ? '​' : value }
}
