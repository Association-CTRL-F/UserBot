import type { Kysely } from 'kysely'
import type { ModerationDatabase } from '../../../core/database/moderation_database.ts'

export type Warning = {
	readonly id: number
	readonly discordId: string
	readonly executorId: string | null
	readonly executorUsername: string | null
	readonly reason: string | null
	readonly preuve: string | null
	/** Secondes Unix. */
	readonly timestamp: number | null
}

export type CreateWarningInput = {
	readonly discordId: string
	readonly username: string
	readonly avatar: string | null
	readonly executorId: string
	readonly executorUsername: string
	readonly reason: string
	readonly preuve: string | null
	/** Secondes Unix. */
	readonly timestamp: number
}

type WarningRow = {
	readonly id: number
	readonly discord_id: string
	readonly executor_id: string | null
	readonly executor_username: string | null
	readonly reason: string | null
	readonly preuve: string | null
	/** VARCHAR en base : secondes Unix sous forme de chaîne. */
	readonly timestamp: string
}

/** `warnings_logs.timestamp` est un VARCHAR : une valeur non numérique donne `null`. */
function parseTimestamp(raw: string): number | null {
	return /^\d+$/.test(raw) ? Number(raw) : null
}

function toWarning(row: Readonly<WarningRow>): Warning {
	return {
		id: row.id,
		discordId: row.discord_id,
		executorId: row.executor_id,
		executorUsername: row.executor_username,
		reason: row.reason,
		preuve: row.preuve,
		timestamp: parseTimestamp(row.timestamp),
	}
}

const COLUMNS = [
	'id',
	'discord_id',
	'executor_id',
	'executor_username',
	'reason',
	'preuve',
	'timestamp',
] as const

/** Avertissements (table `warnings_logs` de la base `moderation`, partagée avec d'autres services). */
export class WarningRepository {
	readonly #db: Kysely<ModerationDatabase>

	constructor(db: Kysely<ModerationDatabase>) {
		this.#db = db
	}

	async create(input: Readonly<CreateWarningInput>): Promise<void> {
		await this.#db
			.insertInto('warnings_logs')
			.values({
				discord_id: input.discordId,
				username: input.username,
				avatar: input.avatar,
				executor_id: input.executorId,
				executor_username: input.executorUsername,
				reason: input.reason,
				preuve: input.preuve,
				timestamp: String(input.timestamp),
			})
			.execute()
	}

	async findById(id: number): Promise<Warning | null> {
		const row = await this.#db
			.selectFrom('warnings_logs')
			.select(COLUMNS)
			.where('id', '=', id)
			.executeTakeFirst()
		return row ? toWarning(row) : null
	}

	/** Avertissements d'un membre, du plus récent au plus ancien. */
	async listByDiscordId(discordId: string): Promise<readonly Warning[]> {
		const rows = await this.#db
			.selectFrom('warnings_logs')
			.select(COLUMNS)
			.where('discord_id', '=', discordId)
			// Chaînes de 10 chiffres : l'ordre texte est aussi l'ordre chronologique.
			.orderBy('timestamp', 'desc')
			.orderBy('id', 'desc')
			.execute()
		return rows.map(toWarning)
	}

	async countByDiscordId(discordId: string): Promise<number> {
		const row = await this.#db
			.selectFrom('warnings_logs')
			.select((eb) => eb.fn.countAll<string>().as('total'))
			.where('discord_id', '=', discordId)
			.executeTakeFirst()
		return Number(row?.total ?? 0)
	}

	/** Renvoie `false` si l'avertissement n'existe pas. */
	async updateReason(id: number, reason: string): Promise<boolean> {
		const result = await this.#db
			.updateTable('warnings_logs')
			.set({ reason })
			.where('id', '=', id)
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Renvoie `false` si l'avertissement n'existe pas. */
	async deleteById(id: number): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('warnings_logs')
			.where('id', '=', id)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	/** Supprime tous les avertissements d'un membre ; renvoie leur nombre. */
	async deleteByDiscordId(discordId: string): Promise<number> {
		const result = await this.#db
			.deleteFrom('warnings_logs')
			.where('discord_id', '=', discordId)
			.executeTakeFirst()
		return Number(result.numDeletedRows)
	}
}
