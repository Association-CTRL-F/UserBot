import { SHIFUMI_CHOICES } from './shifumi_choice.ts'
import type { ShifumiChoice } from './shifumi_choice.ts'

/** Choix correspondant au texte d'un bouton ; `null` s'il est inconnu. */
export function parseShifumiChoice(value: string | undefined): ShifumiChoice | null {
	return SHIFUMI_CHOICES.find((choice) => choice === value) ?? null
}
