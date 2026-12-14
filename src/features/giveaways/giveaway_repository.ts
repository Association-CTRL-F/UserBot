import type { Kysely, Selectable } from 'kysely'
import type { GiveawaysTable } from '../../core/database/tables/giveaways_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import type { Giveaway } from './giveaway.ts'
import { parseExcludedUserIds } from './parse_excluded_user_ids.ts'

const STALE_DRAWING_MS = 15 * 60_000
const MAX_ERROR_LENGTH = 1000

export type GiveawayDraftInput = {
	readonly guildId: string
	readonly prize: string
	readonly winnerCount: number
	readonly channelId: string
	readonly durationMs: number
}

export type CreateGiveawayInput = GiveawayDraftInput & { readonly hostUserId: string }

export type UpdateGiveawayInput = GiveawayDraftInput & { readonly id: string }

export type StartGiveawayInput = {
	readonly id: string
	readonly guildId: string
	readonly messageId: string
	readonly startsAt: Date
	readonly endsAt: Date
}

type GiveawayRow = Pick<
	Selectable<GiveawaysTable>,
	| 'id'
	| 'guild_id'
	| 'prize'
	| 'winner_count'
	| 'channel_id'
	| 'duration_ms'
	| 'host_user_id'
	| 'message_id'
	| 'excluded_user_ids'
	| 'status'
	| 'ends_at'
>

const COLUMNS = [
	'id',
	'guild_id',
	'prize',
	'winner_count',
	'channel_id',
	'duration_ms',
	'host_user_id',
	'message_id',
	'excluded_user_ids',
	'status',
	'ends_at',
] as const

function toGiveaway(row: Readonly<GiveawayRow>): Giveaway {
	return {
		id: row.id,
		guildId: row.guild_id,
		prize: row.prize,
		winnerCount: row.winner_count,
		channelId: row.channel_id,
		durationMs: Number(row.duration_ms),
		hostUserId: row.host_user_id,
		messageId: row.message_id,
		excludedUserIds: parseExcludedUserIds(row.excluded_user_ids),
		status: row.status,
		endsAt: row.ends_at,
	}
}

/** Giveaways durables : brouillon, en cours, tirage, puis terminé / annulé / en erreur. */
export class GiveawayRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async list(guildId: string): Promise<readonly Giveaway[]> {
		const rows = await this.#db
			.selectFrom('giveaways')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.orderBy('created_at', 'desc')
			.orderBy('id', 'desc')
			.execute()
		return rows.map(toGiveaway)
	}

	async get(id: string, guildId: string): Promise<Giveaway | null> {
		const row = await this.#db
			.selectFrom('giveaways')
			.select(COLUMNS)
			.where('id', '=', id)
			.where('guild_id', '=', guildId)
			.executeTakeFirst()
		return row ? toGiveaway(row) : null
	}

	async createDraft(input: Readonly<CreateGiveawayInput>): Promise<string> {
		const result = await this.#db
			.insertInto('giveaways')
			.values({
				guild_id: input.guildId,
				prize: input.prize,
				winner_count: input.winnerCount,
				channel_id: input.channelId,
				duration_ms: String(input.durationMs),
				host_user_id: input.hostUserId,
				status: 'draft',
				excluded_user_ids: '[]',
			})
			.executeTakeFirstOrThrow()
		return String(result.insertId)
	}

	async updateDraft(input: Readonly<UpdateGiveawayInput>): Promise<boolean> {
		const result = await this.#db
			.updateTable('giveaways')
			.set({
				prize: input.prize,
				winner_count: input.winnerCount,
				channel_id: input.channelId,
				duration_ms: String(input.durationMs),
			})
			.where('id', '=', input.id)
			.where('guild_id', '=', input.guildId)
			.where('status', '=', 'draft')
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	async deleteDraft(id: string, guildId: string): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('giveaways')
			.where('id', '=', id)
			.where('guild_id', '=', guildId)
			.where('status', '=', 'draft')
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	/** Passe un brouillon en cours une fois son message publié ; `false` s'il a changé d'état entre-temps. */
	async start(input: Readonly<StartGiveawayInput>): Promise<boolean> {
		const result = await this.#db
			.updateTable('giveaways')
			.set({
				message_id: input.messageId,
				starts_at: input.startsAt,
				ends_at: input.endsAt,
				status: 'running',
				failure_reason: null,
			})
			.where('id', '=', input.id)
			.where('guild_id', '=', input.guildId)
			.where('status', '=', 'draft')
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Avance la fin d'un giveaway en cours à maintenant : le scheduler le tirera à son prochain passage. */
	async endNow(id: string, guildId: string, now: Date = new Date()): Promise<boolean> {
		const result = await this.#db
			.updateTable('giveaways')
			.set({ ends_at: now })
			.where('id', '=', id)
			.where('guild_id', '=', guildId)
			.where('status', '=', 'running')
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	async cancel(id: string, guildId: string): Promise<boolean> {
		const result = await this.#db
			.updateTable('giveaways')
			.set({ status: 'cancelled' })
			.where('id', '=', id)
			.where('guild_id', '=', guildId)
			.where('status', 'in', ['draft', 'running'])
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Giveaways échus passés en `drawing`. Les tirages interrompus depuis plus de 15 min passent en `failed`. */
	async claimDue(limit: number, now: Date = new Date()): Promise<readonly Giveaway[]> {
		return this.#db.transaction().execute(async (trx) => {
			await trx
				.updateTable('giveaways')
				.set({
					status: 'failed',
					failure_reason: 'Tirage interrompu : vérification ou reroll manuel requis',
				})
				.where('status', '=', 'drawing')
				.where('updated_at', '<', new Date(now.getTime() - STALE_DRAWING_MS))
				.execute()
			const rows = await trx
				.selectFrom('giveaways')
				.select(COLUMNS)
				.where('status', '=', 'running')
				.where('ends_at', '<=', now)
				.orderBy('ends_at', 'asc')
				.limit(limit)
				.forUpdate()
				.execute()
			if (rows.length === 0) {
				return []
			}
			await trx
				.updateTable('giveaways')
				.set({ status: 'drawing' })
				.where(
					'id',
					'in',
					rows.map((row) => row.id),
				)
				.execute()
			return rows.map(toGiveaway)
		})
	}

	/** Réserve un giveaway terminé ou en erreur pour un reroll (passage en `drawing`) ; `null` si impossible. */
	async claimForReroll(id: string, guildId: string): Promise<Giveaway | null> {
		return this.#db.transaction().execute(async (trx) => {
			const row = await trx
				.selectFrom('giveaways')
				.select(COLUMNS)
				.where('id', '=', id)
				.where('guild_id', '=', guildId)
				.where('status', 'in', ['ended', 'failed'])
				.forUpdate()
				.executeTakeFirst()
			if (row === undefined) {
				return null
			}
			await trx
				.updateTable('giveaways')
				.set({ status: 'drawing', failure_reason: null })
				.where('id', '=', id)
				.execute()
			return toGiveaway(row)
		})
	}

	/**
	 * Clôt un tirage : statut `ended`, exclusions mises à jour et gagnants enregistrés à la suite des
	 * précédents (un reroll ne réécrit pas les positions). `false` si le giveaway n'était plus en `drawing`.
	 */
	async finish(
		id: string,
		winnerIds: readonly string[],
		excludedUserIds: readonly string[],
		now: Date = new Date(),
	): Promise<boolean> {
		return this.#db.transaction().execute(async (trx) => {
			const result = await trx
				.updateTable('giveaways')
				.set({
					status: 'ended',
					excluded_user_ids: JSON.stringify(excludedUserIds),
					drawn_at: now,
					failure_reason: null,
				})
				.where('id', '=', id)
				.where('status', '=', 'drawing')
				.executeTakeFirst()
			if (result.numUpdatedRows === 0n) {
				return false
			}
			if (winnerIds.length > 0) {
				const last = await trx
					.selectFrom('giveaway_winners')
					.select((eb) => eb.fn.max('position').as('position'))
					.where('giveaway_id', '=', id)
					.executeTakeFirst()
				const firstPosition = (last?.position ?? 0) + 1
				await trx
					.insertInto('giveaway_winners')
					.values(
						winnerIds.map((userId, index) => ({
							giveaway_id: id,
							user_id: userId,
							position: firstPosition + index,
						})),
					)
					.ignore()
					.execute()
			}
			return true
		})
	}

	async fail(id: string, error: string): Promise<void> {
		await this.#db
			.updateTable('giveaways')
			.set({ status: 'failed', failure_reason: error.slice(0, MAX_ERROR_LENGTH) })
			.where('id', '=', id)
			.where('status', '=', 'drawing')
			.execute()
	}
}
