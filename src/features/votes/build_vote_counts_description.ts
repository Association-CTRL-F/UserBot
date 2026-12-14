import type { PollChoice } from '../../core/database/tables/poll_votes_table.ts'

export type VoteCounts = Readonly<Record<PollChoice, number>>

/** Description d'un vote anonyme : `✅ : n\n⌛ : n\n❌ : n`. */
export function buildVoteCountsDescription(counts: VoteCounts): string {
	return `✅ : ${counts.yes}\n⌛ : ${counts.wait}\n❌ : ${counts.no}`
}
