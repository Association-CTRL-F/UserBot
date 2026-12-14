import { AffiliateError } from './affiliate_error.ts'
import { shortUrlResponseSchema } from './short_url_response_schema.ts'

const API_URL = 'https://api.ctrl-f.info/api/urls'
const TIMEOUT_MS = 10_000

type CreateShortUrlInput = {
	readonly longUrl: string
	readonly apiKey: string
	/** Remplaçable dans les tests. */
	readonly fetcher?: typeof fetch
}

/** Crée un lien court via l'API du raccourcisseur ; lève `AffiliateError` en cas d'échec. */
export async function createShortUrl(input: Readonly<CreateShortUrlInput>): Promise<string> {
	const fetcher = input.fetcher ?? fetch
	let response: Response
	try {
		response = await fetcher(API_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Authorization: input.apiKey },
			body: JSON.stringify({ long_url: input.longUrl }),
			signal: AbortSignal.timeout(TIMEOUT_MS),
		})
	} catch (error) {
		throw new AffiliateError("L'API de création de liens ne répond pas 😕", { cause: error })
	}

	let json: unknown
	try {
		json = await response.json()
	} catch {
		throw new AffiliateError("Réponse invalide de l'API 😕")
	}
	const parsed = shortUrlResponseSchema.safeParse(json)
	if (!parsed.success) {
		throw new AffiliateError("Réponse invalide de l'API 😕")
	}
	const shortUrl = parsed.data.data?.short_url
	if (!response.ok || shortUrl === undefined) {
		const message = parsed.data.status_message
		throw new AffiliateError(
			message === undefined || message === null || message === ''
				? 'Une erreur est survenue lors de la création du lien 😕'
				: message,
		)
	}
	return shortUrl
}
