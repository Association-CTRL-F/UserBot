/** Sous-ensemble d'une pièce jointe Discord utile à l'analyse (compatible avec `Attachment`). */
export type SpamAttachmentInput = {
	readonly name: string | null
	readonly contentType: string | null
	readonly size: number
	readonly width: number | null
	readonly height: number | null
	readonly url: string
	readonly proxyURL: string | null
}
