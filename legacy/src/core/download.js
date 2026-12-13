const DEFAULT_MAX_BYTES = 8 * 1024 * 1024

export const downloadBuffer = async (
	url,
	{ maxBytes = DEFAULT_MAX_BYTES, timeoutMs = 10_000 } = {},
) => {
	const response = await fetch(url, {
		signal: AbortSignal.timeout(timeoutMs),
		headers: { 'user-agent': 'UserBot/27' },
	})
	if (!response.ok) throw new Error(`Téléchargement impossible : HTTP ${response.status}`)
	const declaredLength = Number(response.headers.get('content-length') || 0)
	if (declaredLength > maxBytes)
		throw new Error(`Fichier trop volumineux (${declaredLength} octets)`)
	if (!response.body) throw new Error('Réponse sans contenu')

	const chunks = []
	let total = 0
	for await (const chunk of response.body) {
		total += chunk.length
		if (total > maxBytes) throw new Error(`Fichier trop volumineux (> ${maxBytes} octets)`)
		chunks.push(chunk)
	}
	return Buffer.concat(chunks, total)
}
