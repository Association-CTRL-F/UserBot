import type { PollChoice } from '../../core/database/tables/poll_votes_table.ts'

const CHOICES: readonly string[] = ['yes', 'wait', 'no']

function isPollChoice(value: string | undefined): value is PollChoice {
	return value !== undefined && CHOICES.includes(value)
}

/** Choix porté par les arguments d'un customId `vote:<choix>` ; `null` si ce n'est pas un choix. */
export function resolveVoteChoice(args: readonly string[]): PollChoice | null {
	const [choice, ...rest] = args
	return rest.length === 0 && isPollChoice(choice) ? choice : null
}
