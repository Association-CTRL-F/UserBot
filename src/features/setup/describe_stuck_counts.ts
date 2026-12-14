import type { DiagnosticLine } from './diagnostic_line.ts'
import type { StuckCount } from './stuck_count.ts'

/** Un avertissement par catégorie non vide ; une seule ligne « ok » si tout est à zéro. */
export function describeStuckCounts(counts: readonly StuckCount[]): readonly DiagnosticLine[] {
	const stuck = counts.filter((entry) => entry.count > 0)
	if (stuck.length === 0) {
		return [{ status: 'ok', label: 'Aucun élément planifié en échec' }]
	}
	return stuck.map((entry) => ({
		status: 'warning',
		label: `${entry.label} : ${entry.count}`,
	}))
}
