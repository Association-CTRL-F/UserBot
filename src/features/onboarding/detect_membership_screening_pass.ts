const RECENT_JOIN_MS = 7 * 24 * 3_600_000

export type MembershipScreeningInput = {
	/** L'ancienne version du membre n'était pas en cache (seul l'identifiant est connu). */
	readonly oldMemberPartial: boolean
	readonly oldPending: boolean | null
	readonly newPending: boolean | null
	readonly newHasMemberRole: boolean
	readonly joinedAt: Date | null
	readonly now: Date
}

/**
 * Vrai quand la mise à jour correspond au passage du filtre d'adhésion (écran de règles).
 * Heuristique : avec un ancien membre partiel, `old.pending` vaut `null` et la transition ne se
 * voit pas ; on accepte donc « ancien partiel ou en attente, nouveau plus en attente, sans rôle
 * membre, arrivé il y a moins de 7 jours ». Sans date d'arrivée, seul un ancien membre complet
 * est accepté.
 */
export function detectMembershipScreeningPass(input: Readonly<MembershipScreeningInput>): boolean {
	if (input.newPending !== false || input.newHasMemberRole) {
		return false
	}
	if (!input.oldMemberPartial && input.oldPending !== true) {
		return false
	}
	if (input.joinedAt === null) {
		return !input.oldMemberPartial
	}
	return input.now.getTime() - input.joinedAt.getTime() < RECENT_JOIN_MS
}
