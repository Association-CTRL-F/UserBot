/** Libellés des codes de détection, pour les modérateurs. Les codes restent en base (explanation). */
const REASON_LABELS: Readonly<Record<string, string>> = {
	exact_text: 'texte identique',
	fuzzy_text: 'texte presque identique',
	same_prefix: 'même début de texte',
	same_tokens: 'mêmes mots',
	random_suffix: 'même texte suivi de caractères aléatoires',
	same_text_random_tail: 'même texte avec une fin aléatoire',
	same_attachments: 'mêmes pièces jointes',
	same_attachments_random_text: 'mêmes pièces jointes, texte aléatoire',
	same_attachment_hash: 'une pièce jointe identique',
	same_attachment_hash_random_text: 'une pièce jointe identique, texte aléatoire',
	same_image_album: "même album d'images",
	same_album_metadata: 'album de fichiers aux mêmes caractéristiques',
	same_album_metadata_random_text:
		'album de fichiers aux mêmes caractéristiques, texte aléatoire',
	similar_image_album: "album d'images visuellement proches",
	similar_image_album_random_text: "album d'images visuellement proches, texte aléatoire",
	similar_image_visual_hash: 'image visuellement proche',
	similar_image_random_text: 'image visuellement proche, texte aléatoire',
	multi_image_album_random_text: "série d'albums d'images, texte aléatoire",
	multi_image_album_empty_text: "série d'albums d'images sans texte",
	image_burst_random_text: "rafale d'images, texte aléatoire",
	image_burst_empty_text: "rafale d'images sans texte",
}

/** Traduit les codes de détection en une ligne lisible ; un code inconnu est affiché tel quel. */
export function describeSpamReasons(reasons: readonly string[]): string {
	if (reasons.length === 0) {
		return 'similarité'
	}
	return reasons.map((reason) => REASON_LABELS[reason] ?? reason).join(' ; ')
}
