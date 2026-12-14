import { parseCustomId } from '../../app/interactions/parse_custom_id.ts'
import type { PollChoice } from '../../core/database/tables/poll_votes_table.ts'
import { VOTE_PREFIX } from './vote_prefix.ts'

const CHOICES: readonly string[] = ['yes', 'wait', 'no']

function isPollChoice(value: string | undefined): value is PollChoice {
	return value !== undefined && CHOICES.includes(value)
}

/**
 * Choix porté par un customId : `vote:yes` (nouveaux votes) ou `yes` / `wait` / `no` seuls
 * (boutons des votes déjà publiés avant la refonte). `null` si le customId n'est pas un choix.
 */
export function resolveVoteChoice(customId: string): PollChoice | null {
	const { prefix, args } = parseCustomId(customId)
	if (prefix === VOTE_PREFIX) {
		const [choice] = args
		return isPollChoice(choice) ? choice : null
	}
	return args.length === 0 && isPollChoice(prefix) ? prefix : null
}
