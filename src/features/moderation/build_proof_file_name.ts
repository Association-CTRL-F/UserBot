/** Nom de fichier neutre pour une preuve ré-envoyée : conserve uniquement l'extension d'origine. */
export function buildProofFileName(originalName: string): string {
	const match = /\.([a-z0-9]{1,5})$/i.exec(originalName)
	return match?.[1] === undefined ? 'preuve' : `preuve.${match[1].toLowerCase()}`
}
