/** Analyse une adresse web ; `null` si elle est invalide ou n'utilise pas http/https. */
export function parseHttpUrl(input: string): URL | null {
	let url: URL
	try {
		url = new URL(input)
	} catch {
		return null
	}
	return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
}
