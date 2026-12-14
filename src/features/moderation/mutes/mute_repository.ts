import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../../core/database/userbot_database.ts'
import { computeMuteRetry } from './compute_mute_retry.ts'

const STALE_PROCESSING_MS = 15 * 60_000
const MAX_ERROR_LENGTH = 1000

export type Mute = {
	readonly id: string
	readonly guildId: string
	readonly userId: string
	readonly moderatorUserId: string | null
	readonly reason: string | null
	readonly startsAt: Date
	readonly endsAt: Date
	readonly attempts: number
}

export type ActivateMuteInput = {
	readonly guildId: string
	readonly userId: string
	readonly moderatorUserId: string
	readonly reason: string
	readonly startsAt: Date
	readonly endsAt: Date
}

type MuteRow = {
	readonly id: string
	readonly guild_id: string
	readonly user_id: string
	readonly moderator_user_id: string | null
	readonly reason: string | null
	readonly starts_at: Date
	readonly ends_at: Date
	readonly attempts: number
}

const COLUMNS = [
	'id',
	'guild_id',
	'user_id',
	'moderator_user_id',
	'reason',
	'starts_at',
	'ends_at',
	'attempts',
] as const

function toMute(row: Readonly<MuteRow>): Mute {
	return {
		id: row.id,
		guildId: row.guild_id,
		userId: row.user_id,
		moderatorUserId: row.moderator_user_id,
		reason: row.reason,
		startsAt: row.starts_at,
		endsAt: row.ends_at,
		attempts: row.attempts,
	}
}

/**
 * Mutes par rôle. L'historique est conservé ; l'index unique sur `active_user_id` garantit
 * au plus un mute actif (ou en cours de levée) par membre.
 */
export class MuteRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Remplace le mute actif du membre (s'il y en a un) par un nouveau, dans une transaction. */
	async activate(input: Readonly<ActivateMuteInput>): Promise<void> {
		await this.#db.transaction().execute(async (trx) => {
			await trx
				.updateTable('moderation_mutes')
				.set({ status: 'revoked' })
				.where('guild_id', '=', input.guildId)
				.where('user_id', '=', input.userId)
				.where('status', 'in', ['active', 'processing'])
				.execute()
			await trx
				.insertInto('moderation_mutes')
				.values({
					guild_id: input.guildId,
					user_id: input.userId,
					moderator_user_id: input.moderatorUserId,
					reason: input.reason,
					starts_at: input.startsAt,
					ends_at: input.endsAt,
					status: 'active',
				})
				.execute()
		})
	}

	/** Mute actif du membre, `null` s'il n'en a pas (utilisé pour ré-appliquer le rôle au retour d'un membre). */
	async findActive(guildId: string, userId: string): Promise<Mute | null> {
		const row = await this.#db
			.selectFrom('moderation_mutes')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.where('status', '=', 'active')
			.executeTakeFirst()
		return row ? toMute(row) : null
	}

	/** Révoque le mute actif ; renvoie `false` s'il n'y en avait pas. */
	async revoke(guildId: string, userId: string): Promise<boolean> {
		const result = await this.#db
			.updateTable('moderation_mutes')
			.set({ status: 'revoked' })
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.where('status', 'in', ['active', 'processing'])
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Mutes échus passés en `processing`. Les `processing` abandonnés depuis plus de 15 min sont repris. */
	async claimExpired(limit: number): Promise<readonly Mute[]> {
		const now = new Date()
		return this.#db.transaction().execute(async (trx) => {
			await trx
				.updateTable('moderation_mutes')
				.set({ status: 'active', last_error: 'Reprise après interruption du worker' })
				.where('status', '=', 'processing')
				.where('updated_at', '<', new Date(now.getTime() - STALE_PROCESSING_MS))
				.execute()
			const rows = await trx
				.selectFrom('moderation_mutes')
				.select(COLUMNS)
				.where('status', '=', 'active')
				.where('ends_at', '<=', now)
				.where((eb) =>
					eb.or([eb('next_attempt_at', 'is', null), eb('next_attempt_at', '<=', now)]),
				)
				.orderBy('ends_at', 'asc')
				.limit(limit)
				.forUpdate()
				.execute()
			if (rows.length === 0) {
				return []
			}
			await trx
				.updateTable('moderation_mutes')
				.set({ status: 'processing' })
				.where(
					'id',
					'in',
					rows.map((row) => row.id),
				)
				.execute()
			return rows.map(toMute)
		})
	}

	/** Vrai tant que la ligne est en cours de levée (faux si un modérateur l'a révoquée entre-temps). */
	async isProcessing(id: string): Promise<boolean> {
		const row = await this.#db
			.selectFrom('moderation_mutes')
			.select('id')
			.where('id', '=', id)
			.where('status', '=', 'processing')
			.executeTakeFirst()
		return row !== undefined
	}

	async markExpired(id: string): Promise<void> {
		await this.#db
			.updateTable('moderation_mutes')
			.set({ status: 'expired' })
			.where('id', '=', id)
			.where('status', '=', 'processing')
			.execute()
	}

	/** Enregistre un échec de levée : nouvel essai plus tard, ou `failed` après 5 échecs. */
	async markFailed(id: string, error: string): Promise<void> {
		await this.#db.transaction().execute(async (trx) => {
			const row = await trx
				.selectFrom('moderation_mutes')
				.select('attempts')
				.where('id', '=', id)
				.where('status', '=', 'processing')
				.forUpdate()
				.executeTakeFirst()
			if (row === undefined) {
				return
			}
			const attempts = row.attempts + 1
			const plan = computeMuteRetry(attempts, new Date())
			await trx
				.updateTable('moderation_mutes')
				.set({
					status: plan.status,
					attempts,
					next_attempt_at: plan.nextAttemptAt,
					last_error: error.slice(0, MAX_ERROR_LENGTH),
				})
				.where('id', '=', id)
				.execute()
		})
	}
}
