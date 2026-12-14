/** Vrai si le pied d'embed est celui d'un bon-plan (« Bon-plan proposé/clôturé par … »). */
export function isBonPlanFooter(text: string | null | undefined): boolean {
	return text?.startsWith('Bon-plan') === true
}
