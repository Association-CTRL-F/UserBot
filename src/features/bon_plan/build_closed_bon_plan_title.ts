const CLOSED_PREFIX = '[TERMINÉ] '

/** Titre d'un bon-plan clôturé : préfixe « [TERMINÉ] » ajouté une seule fois. */
export function buildClosedBonPlanTitle(title: string | null): string {
	if (title?.startsWith(CLOSED_PREFIX) === true) {
		return title
	}
	return `${CLOSED_PREFIX}${title ?? 'Bon-plan'}`
}
