/** Ce qui compte pour l'anti-spam dans une version d'un message. */
export type SpamRelevantContent = {
	readonly content: string
	readonly attachmentIds: readonly string[]
}

/**
 * Une mise à jour de message mérite une nouvelle inspection si l'auteur l'a modifiée
 * (`editedTimestamp` posé : un aperçu de lien ou un épinglage n'en pose pas) et que le texte
 * ou les pièces jointes ont changé. Ancienne version inconnue (hors cache) : on inspecte.
 */
export function isSpamRelevantEdit(
	before: Readonly<SpamRelevantContent> | null,
	after: Readonly<SpamRelevantContent>,
	editedTimestamp: number | null,
): boolean {
	if (editedTimestamp === null) {
		return false
	}
	if (before === null) {
		return true
	}
	const sameAttachments =
		before.attachmentIds.length === after.attachmentIds.length &&
		before.attachmentIds.every((id) => after.attachmentIds.includes(id))
	return before.content !== after.content || !sameAttachments
}
