import type { DiagnosticLine } from './diagnostic_line.ts'

/** Rouge s'il y a une erreur, orange s'il n'y a que des avertissements, vert sinon. */
export function pickDiagnosticColor(lines: readonly DiagnosticLine[]): `#${string}` {
	if (lines.some((line) => line.status === 'error')) {
		return '#BB2528'
	}
	return lines.some((line) => line.status === 'warning') ? '#E67E22' : '#57C92A'
}
