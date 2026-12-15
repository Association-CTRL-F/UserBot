// /interactions/{id}/{token}/... et /webhooks/{id}/{token}/... : le jeton permet de répondre ou
// de modifier les messages du bot pendant 15 minutes, il ne doit pas partir dans les traces.
const TOKEN_SEGMENT = /\/(interactions|webhooks)\/(\d+)\/[^/?#]+/g

/** Masque les jetons d'interaction et de webhook d'une URL de l'API Discord. */
export function redactDiscordUrl(url: string): string {
	return url.replace(TOKEN_SEGMENT, '/$1/$2/:token')
}
