import type { ChannelAccess } from './channel_access.ts'
import { describeAccessProblem } from './describe_access_problem.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'

export type ChannelAccessEntry = {
	readonly channelId: string
	readonly access: ChannelAccess
}

/**
 * Une seule ligne pour une liste de salons : combien sont utilisables, et le problème de
 * chacun des autres. `problemStatus` dit la gravité d'un salon inutilisable dans cette liste.
 */
export function describeChannelListAccess(
	label: string,
	entries: readonly ChannelAccessEntry[],
	problemStatus: 'error' | 'warning',
): DiagnosticLine {
	const problems = entries.flatMap((entry) => {
		const problem = describeAccessProblem(entry.access)
		return problem === null ? [] : [`<#${entry.channelId}> ${problem}`]
	})
	const fullLabel = `${label} (${entries.length - problems.length}/${entries.length})`
	return problems.length === 0
		? { status: 'ok', label: fullLabel }
		: { status: problemStatus, label: fullLabel, detail: problems.join(' ; ') }
}
