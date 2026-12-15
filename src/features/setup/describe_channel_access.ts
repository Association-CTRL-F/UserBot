import type { ChannelAccess } from './channel_access.ts'
import { describeAccessProblem } from './describe_access_problem.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'

/** Ligne de diagnostic d'un salon configuré : erreur s'il est introuvable, caché ou mal réglé. */
export function describeChannelAccess(
	label: string,
	channelId: string,
	access: Readonly<ChannelAccess>,
): DiagnosticLine {
	const problem = describeAccessProblem(access)
	const fullLabel = `${label} <#${channelId}>`
	return problem === null
		? { status: 'ok', label: fullLabel }
		: { status: 'error', label: fullLabel, detail: problem }
}
