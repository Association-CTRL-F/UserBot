import { extname } from 'node:path'

/**
 * Nom d'une image renvoyée avec la décision. Elle garde l'extension du rapport d'origine : WebP,
 * JPEG pour les anciens rapports, ou celle du fichier posté s'il n'a pas pu être réduit.
 */
export function spamDecisionImageName(url: string, position: number): string {
	const extension = URL.canParse(url) ? extname(new URL(url).pathname).toLowerCase() : ''
	return `spam-decision-${position}${/^\.[a-z0-9]{1,5}$/.test(extension) ? extension : '.png'}`
}
