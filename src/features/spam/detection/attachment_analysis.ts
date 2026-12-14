/** Résultat de l'analyse d'une pièce jointe : empreinte exacte et visuelle, ou métadonnées à défaut. */
export type AttachmentAnalysis = {
	readonly fingerprint: string
	readonly exactHash: string | null
	readonly metaFingerprint: string
	readonly visualHash: string | null
	readonly isImage: boolean
	readonly strength: 'hash' | 'meta'
}
