import { parseDuration } from '../../shared/parse_duration.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'

const LABEL = 'Durée du rôle nouveau membre (TIMEOUT_JOIN)'

/** Affiche la valeur configurée et sa durée interprétée en secondes ; erreur si elle est illisible. */
export function describeJoinTimeout(timeoutJoin: string): DiagnosticLine {
	const durationMs = parseDuration(timeoutJoin)
	if (durationMs === null) {
		return {
			status: 'error',
			label: LABEL,
			detail: `« ${timeoutJoin} » n'est pas une durée valide`,
		}
	}
	return { status: 'ok', label: `${LABEL} : ${timeoutJoin} (${Math.round(durationMs / 1000)} s)` }
}
