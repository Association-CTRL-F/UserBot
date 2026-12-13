import { DownloadError } from './download_error.ts'

type DownloadOptions = {
	readonly maxBytes?: number
	readonly timeoutMs?: number
}

const DEFAULT_MAX_BYTES = 8 * 1024 * 1024

/** Télécharge un fichier externe en limitant sa taille et sa durée. */
export async function downloadBuffer(
	url: string | URL,
	options: Readonly<DownloadOptions> = {},
): Promise<Buffer> {
	const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES
	const response = await fetch(url, {
		signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
		headers: { 'user-agent': 'UserBot/27' },
	})
	if (!response.ok) {
		throw new DownloadError(`Téléchargement impossible : HTTP ${response.status}`)
	}
	const declaredLength = Number(response.headers.get('content-length') ?? 0)
	if (declaredLength > maxBytes) {
		throw new DownloadError(`Fichier trop volumineux (${declaredLength} octets)`)
	}
	if (!response.body) {
		throw new DownloadError('Réponse sans contenu')
	}

	const chunks: Uint8Array[] = []
	let total = 0
	const reader = response.body.getReader()
	for (let result = await reader.read(); !result.done; result = await reader.read()) {
		const chunk: unknown = result.value
		if (!(chunk instanceof Uint8Array)) {
			throw new DownloadError('Flux de réponse invalide')
		}
		total += chunk.length
		if (total > maxBytes) {
			await reader.cancel()
			throw new DownloadError(`Fichier trop volumineux (plus de ${maxBytes} octets)`)
		}
		chunks.push(chunk)
	}
	return Buffer.concat(chunks, total)
}
