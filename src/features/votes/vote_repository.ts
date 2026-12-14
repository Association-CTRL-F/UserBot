import type { Kysely } from 'kysely'
import type { PollChoice } from '../../core/database/tables/poll_votes_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import type { VoteCounts } from './build_vote_counts_description.ts'

export type RecordVoteInput = {
	readonly guildId: string
	readonly messageId: string
	readonly userId: string
	readonly choice: PollChoice
}

export type RecordedVote = {
	/** Choix précédent du membre sur ce vote, `null` s'il votait pour la première fois. */
	readonly previousChoice: PollChoice | null
	readonly counts: VoteCounts
}

/** Votes anonymes : une ligne par membre et par message (clé unique `message_id` + `user_id`). */
export class VoteRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Enregistre ou change le vote du membre, puis compte les voix du message (une seule requête `GROUP BY`). */
	async record(input: Readonly<RecordVoteInput>): Promise<RecordedVote> {
		return this.#db.transaction().execute(async (trx) => {
			const previous = await trx
				.selectFrom('poll_votes')
				.select('choice')
				.where('message_id', '=', input.messageId)
				.where('user_id', '=', input.userId)
				.forUpdate()
				.executeTakeFirst()
			await trx
				.insertInto('poll_votes')
				.values({
					guild_id: input.guildId,
					message_id: input.messageId,
					user_id: input.userId,
					choice: input.choice,
					updated_at: null,
				})
				.onDuplicateKeyUpdate({ choice: input.choice, updated_at: new Date() })
				.execute()
			const rows = await trx
				.selectFrom('poll_votes')
				.select(['choice', (eb) => eb.fn.countAll<string>().as('total')])
				.where('guild_id', '=', input.guildId)
				.where('message_id', '=', input.messageId)
				.groupBy('choice')
				.execute()
			const counts = { yes: 0, wait: 0, no: 0 }
			for (const row of rows) {
				counts[row.choice] = Number(row.total)
			}
			return { previousChoice: previous?.choice ?? null, counts }
		})
	}
}
