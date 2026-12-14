/** Échappe les caractères spéciaux d'une chaîne pour l'insérer telle quelle dans une expression régulière. */
export function escapeRegex(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
