import type { Kysely } from 'kysely'
import type { ModerationDatabase } from '../../../core/database/moderation_database.ts'

/** Demandes de levée de bannissement (table `demandes_logs`, base `moderation` externe). */
export class DemandesLogRepository {
	readonly #db: Kysely<ModerationDatabase>

	constructor(db: Kysely<ModerationDatabase>) {
		this.#db = db
	}

	async countByDiscordId(discordId: string): Promise<number> {
		const row = await this.#db
			.selectFrom('demandes_logs')
			.select((eb) => eb.fn.countAll<string>().as('total'))
			.where('discord_id', '=', discordId)
			.executeTakeFirst()
		return Number(row?.total ?? 0)
	}
}
