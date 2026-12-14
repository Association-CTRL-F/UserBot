/** Empreinte normalisée d'un message (texte + pièces jointes) utilisée pour détecter les doublons. */
export type SpamPayload = {
	readonly text: string
	readonly attachmentFingerprints: readonly string[]
	readonly attachmentExactHashes: readonly string[]
	readonly attachmentMetaFingerprints: readonly string[]
	readonly attachmentSignature: string
	readonly attachmentMetaSignature: string
	readonly imageVisualHashes: readonly string[]
	readonly attachmentCount: number
	readonly imageAttachmentCount: number
	readonly nonImageAttachmentCount: number
	readonly hasAttachments: boolean
	readonly hasImageAttachments: boolean
}
