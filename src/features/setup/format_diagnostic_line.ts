import type { DiagnosticLine } from './diagnostic_line.ts'

const ICONS = { ok: '✅', warning: '⚠️', error: '❌', skipped: '⚪' } as const

export function formatDiagnosticLine(line: Readonly<DiagnosticLine>): string {
	const base = `${ICONS[line.status]} ${line.label}`
	return line.detail === undefined ? base : `${base} : ${line.detail}`
}
