import type { Kysely } from 'kysely'
import type { ModerationDatabase } from '../../../core/database/moderation_database.ts'

export type BanLogInput = {
	readonly discordId: string
	readonly username: string
	readonly avatar: string | null
	readonly executorId: string
	readonly executorUsername: string
	readonly reason: string
	/** Secondes Unix. */
	readonly timestamp: number
}

/** Historique des bannissements (base `moderation`, partagée avec d'autres services). */
export class BansLogRepository {
	readonly #db: Kysely<ModerationDatabase>

	constructor(db: Kysely<ModerationDatabase>) {
		this.#db = db
	}

	async insert(input: Readonly<BanLogInput>): Promise<void> {
		await this.#db
			.insertInto('bans_logs')
			.values({
				discord_id: input.discordId,
				username: input.username,
				avatar: input.avatar,
				executor_id: input.executorId,
				executor_username: input.executorUsername,
				reason: input.reason,
				timestamp: input.timestamp,
			})
			.execute()
	}

	/**
	 * Retire les lignes du membre. `bans_logs` sert de liste des bannissements en cours pour le
	 * site de modération externe : un déban doit donc la vider.
	 */
	async deleteByDiscordId(discordId: string): Promise<void> {
		await this.#db.deleteFrom('bans_logs').where('discord_id', '=', discordId).execute()
	}

	/** Nombre de bannissements enregistrés pour ce membre. */
	async countByDiscordId(discordId: string): Promise<number> {
		const row = await this.#db
			.selectFrom('bans_logs')
			.select((eb) => eb.fn.countAll<string>().as('total'))
			.where('discord_id', '=', discordId)
			.executeTakeFirst()
		return Number(row?.total ?? 0)
	}
}
