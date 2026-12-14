import type { Kysely } from 'kysely'
import type { ScheduledTaskType } from '../../core/database/tables/scheduled_tasks_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { computeFailureOutcome } from './compute_failure_outcome.ts'
import type { ScheduledTask } from './scheduled_task.ts'

const STALE_PROCESSING_MS = 15 * 60_000
const MAX_ERROR_LENGTH = 1000

export type ScheduleTaskInput = {
	readonly guildId: string
	readonly type: ScheduledTaskType
	readonly targetId: string
	readonly dueAt: Date
	/** Objet sérialisable en JSON, ou `null` si la tâche n'a pas de données. */
	readonly payload: Readonly<Record<string, unknown>> | null
}

export class ScheduledTaskRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Planifie une tâche ; une tâche existante pour la même cible est remplacée et réinitialisée. */
	async schedule(input: Readonly<ScheduleTaskInput>): Promise<void> {
		const payload = input.payload === null ? null : JSON.stringify(input.payload)
		await this.#db
			.insertInto('scheduled_tasks')
			.values({
				guild_id: input.guildId,
				task_type: input.type,
				target_id: input.targetId,
				payload,
				due_at: input.dueAt,
			})
			.onDuplicateKeyUpdate({
				payload,
				due_at: input.dueAt,
				status: 'pending',
				attempts: 0,
				next_attempt_at: null,
				last_error: null,
			})
			.execute()
	}

	/** Planifie la tâche seulement si aucune n'existe déjà pour cette cible ; renvoie `true` si créée. */
	async scheduleIfAbsent(input: Readonly<ScheduleTaskInput>): Promise<boolean> {
		const result = await this.#db
			.insertInto('scheduled_tasks')
			.ignore()
			.values({
				guild_id: input.guildId,
				task_type: input.type,
				target_id: input.targetId,
				payload: input.payload === null ? null : JSON.stringify(input.payload),
				due_at: input.dueAt,
			})
			.executeTakeFirst()
		return (result.numInsertedOrUpdatedRows ?? 0n) > 0n
	}

	/** Annule la tâche planifiée pour cette cible ; renvoie `true` s'il y en avait une. */
	async cancel(guildId: string, type: ScheduledTaskType, targetId: string): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('scheduled_tasks')
			.where('guild_id', '=', guildId)
			.where('task_type', '=', type)
			.where('target_id', '=', targetId)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	/**
	 * Réclame jusqu'à `limit` tâches échues (ou restées `processing` depuis plus de 15 minutes,
	 * après un arrêt brutal) et les passe en `processing`.
	 */
	async claimDue(limit: number): Promise<ScheduledTask[]> {
		const now = new Date()
		const staleBefore = new Date(now.getTime() - STALE_PROCESSING_MS)
		return await this.#db.transaction().execute(async (trx) => {
			const rows = await trx
				.selectFrom('scheduled_tasks')
				.selectAll()
				.where('due_at', '<=', now)
				.where((eb) =>
					eb.or([
						eb.and([
							eb('status', '=', 'pending'),
							eb.or([
								eb('next_attempt_at', 'is', null),
								eb('next_attempt_at', '<=', now),
							]),
						]),
						eb.and([
							eb('status', '=', 'processing'),
							eb('updated_at', '<', staleBefore),
						]),
					]),
				)
				.orderBy('due_at')
				.limit(limit)
				.forUpdate()
				.execute()
			if (rows.length === 0) {
				return []
			}
			await trx
				.updateTable('scheduled_tasks')
				.set({ status: 'processing', next_attempt_at: now })
				.where(
					'id',
					'in',
					rows.map((row) => row.id),
				)
				.execute()
			return rows.map((row) => ({
				id: row.id,
				guildId: row.guild_id,
				type: row.task_type,
				targetId: row.target_id,
				rawPayload: row.payload,
				attempts: row.attempts,
				dueAt: row.due_at,
			}))
		})
	}

	/** Tâche exécutée : supprimée (sauf si elle a été replanifiée entre-temps). */
	async complete(id: string): Promise<void> {
		await this.#db
			.deleteFrom('scheduled_tasks')
			.where('id', '=', id)
			.where('status', '=', 'processing')
			.execute()
	}

	/** Enregistre un échec : nouvel essai avec délai croissant, puis `failed` au 5e échec. */
	async fail(id: string, error: string): Promise<void> {
		const lastError = error.slice(0, MAX_ERROR_LENGTH)
		await this.#db.transaction().execute(async (trx) => {
			const row = await trx
				.selectFrom('scheduled_tasks')
				.select('attempts')
				.where('id', '=', id)
				.where('status', '=', 'processing')
				.forUpdate()
				.executeTakeFirst()
			if (!row) {
				return
			}
			const outcome = computeFailureOutcome(row.attempts, new Date())
			await trx
				.updateTable('scheduled_tasks')
				.set({
					status: outcome.status,
					attempts: outcome.attempts,
					next_attempt_at: outcome.status === 'pending' ? outcome.nextAttemptAt : null,
					last_error: lastError,
				})
				.where('id', '=', id)
				.execute()
		})
	}
}
