export type VoteEditContext = {
	/** Auteur de la commande d'origine ; `null` pour un vote ancien dont l'origine n'est pas connue. */
	readonly originalAuthorId: string | null
	readonly editorId: string
	readonly editorCanManageMessages: boolean
}

/** L'auteur du vote peut le modifier ; sans auteur connu, seule la permission Gérer les messages le permet. */
export function canEditVote(context: Readonly<VoteEditContext>): boolean {
	if (context.originalAuthorId === null) {
		return context.editorCanManageMessages
	}
	return context.originalAuthorId === context.editorId
}
