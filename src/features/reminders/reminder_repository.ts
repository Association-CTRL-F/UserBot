import type { Kysely, Selectable } from 'kysely'
import type {
	ReminderDeliveryType,
	RemindersTable,
} from '../../core/database/tables/reminders_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { computeNextDue } from './compute_next_due.ts'
import { computeReminderRetry } from './compute_reminder_retry.ts'
import type { Reminder } from './reminder.ts'

const STALE_PROCESSING_MS = 15 * 60_000
const MAX_ERROR_LENGTH = 1000

export type SaveReminderInput = {
	readonly guildId: string
	readonly userId: string
	readonly channelId: string
	readonly content: string
	readonly dueAt: Date
	readonly privateDelivery: boolean
	/** `null` : pas de répétition. */
	readonly recurrenceSeconds: number | null
}

export type UpdateReminderInput = Omit<SaveReminderInput, 'recurrenceSeconds'> & {
	readonly id: string
	/** `undefined` : la répétition actuelle est conservée ; `null` : elle est désactivée. */
	readonly recurrenceSeconds: number | null | undefined
}

type ReminderRow = Pick<
	Selectable<RemindersTable>,
	| 'guild_id'
	| 'user_id'
	| 'channel_id'
	| 'content'
	| 'due_at'
	| 'delivery_type'
	| 'recurrence_seconds'
	| 'status'
	| 'attempts'
	| 'last_error'
	| 'id'
>

const COLUMNS = [
	'id',
	'guild_id',
	'user_id',
	'channel_id',
	'content',
	'due_at',
	'delivery_type',
	'recurrence_seconds',
	'status',
	'attempts',
	'last_error',
] as const

function toReminder(row: Readonly<ReminderRow>): Reminder {
	return {
		id: row.id,
		guildId: row.guild_id,
		userId: row.user_id,
		channelId: row.channel_id,
		content: row.content,
		dueAt: row.due_at,
		deliveryType: row.delivery_type,
		recurrenceSeconds: row.recurrence_seconds === null ? null : Number(row.recurrence_seconds),
		status: row.status,
		attempts: row.attempts,
		lastError: row.last_error,
	}
}

function deliveryTypeOf(privateDelivery: boolean): ReminderDeliveryType {
	return privateDelivery ? 'dm' : 'channel'
}

/** Rappels durables : une ligne par rappel, réclamée par le scheduler à l'échéance. */
export class ReminderRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Rappels de l'utilisateur à venir ou en échec (y compris abandonnés), du plus proche au plus lointain. */
	async listByUser(guildId: string, userId: string): Promise<readonly Reminder[]> {
		const rows = await this.#db
			.selectFrom('reminders')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.where('status', 'in', ['pending', 'processing', 'failed', 'dead'])
			.orderBy('due_at', 'asc')
			.orderBy('id', 'asc')
			.execute()
		return rows.map(toReminder)
	}

	async create(input: Readonly<SaveReminderInput>): Promise<string> {
		const result = await this.#db
			.insertInto('reminders')
			.values({
				guild_id: input.guildId,
				user_id: input.userId,
				channel_id: input.channelId,
				content: input.content,
				due_at: input.dueAt,
				delivery_type: deliveryTypeOf(input.privateDelivery),
				recurrence_seconds:
					input.recurrenceSeconds === null ? null : String(input.recurrenceSeconds),
				status: 'pending',
				attempts: 0,
				next_attempt_at: input.dueAt,
			})
			.executeTakeFirstOrThrow()
		return String(result.insertId)
	}

	/**
	 * Modifie un rappel de l'utilisateur et le remet en file. Seuls les rappels `pending` ou
	 * `failed` sont modifiables : un rappel déjà envoyé, abandonné ou en cours d'envoi ne ressuscite pas.
	 */
	async updateOwned(input: Readonly<UpdateReminderInput>): Promise<boolean> {
		const result = await this.#db
			.updateTable('reminders')
			.set({
				channel_id: input.channelId,
				content: input.content,
				due_at: input.dueAt,
				delivery_type: deliveryTypeOf(input.privateDelivery),
				...(input.recurrenceSeconds === undefined
					? {}
					: {
							recurrence_seconds:
								input.recurrenceSeconds === null
									? null
									: String(input.recurrenceSeconds),
						}),
				status: 'pending',
				attempts: 0,
				next_attempt_at: input.dueAt,
				last_error: null,
				sent_at: null,
			})
			.where('id', '=', input.id)
			.where('guild_id', '=', input.guildId)
			.where('user_id', '=', input.userId)
			.where('status', 'in', ['pending', 'failed'])
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	async deleteOwned(id: string, guildId: string, userId: string): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('reminders')
			.where('id', '=', id)
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	/** Rappels échus passés en `processing`. Les `processing` abandonnés depuis plus de 15 min sont repris. */
	async claimDue(limit: number, now: Date = new Date()): Promise<readonly Reminder[]> {
		return this.#db.transaction().execute(async (trx) => {
			await trx
				.updateTable('reminders')
				.set({
					status: 'failed',
					next_attempt_at: now,
					last_error: 'Reprise après interruption du worker',
				})
				.where('status', '=', 'processing')
				.where('updated_at', '<', new Date(now.getTime() - STALE_PROCESSING_MS))
				.execute()
			const rows = await trx
				.selectFrom('reminders')
				.select(COLUMNS)
				.where('status', 'in', ['pending', 'failed'])
				.where('due_at', '<=', now)
				.where((eb) =>
					eb.or([eb('next_attempt_at', 'is', null), eb('next_attempt_at', '<=', now)]),
				)
				.orderBy('due_at', 'asc')
				.limit(limit)
				.forUpdate()
				.execute()
			if (rows.length === 0) {
				return []
			}
			await trx
				.updateTable('reminders')
				.set({ status: 'processing' })
				.where(
					'id',
					'in',
					rows.map((row) => row.id),
				)
				.execute()
			return rows.map(toReminder)
		})
	}

	/**
	 * Clôt un envoi réussi. Un rappel récurrent repart à `échéance + k × période` (première
	 * strictement après `now`, donc sans dérive) ; sinon il passe à `sent`.
	 */
	async markSent(reminder: Readonly<Reminder>, now: Date = new Date()): Promise<void> {
		const query = this.#db
			.updateTable('reminders')
			.where('id', '=', reminder.id)
			.where('status', '=', 'processing')
		if (reminder.recurrenceSeconds === null || reminder.recurrenceSeconds <= 0) {
			await query.set({ status: 'sent', sent_at: now, last_error: null }).execute()
			return
		}
		const nextDue = computeNextDue(reminder.dueAt, reminder.recurrenceSeconds, now)
		await query
			.set({
				status: 'pending',
				due_at: nextDue,
				next_attempt_at: nextDue,
				attempts: 0,
				sent_at: now,
				last_error: null,
			})
			.execute()
	}

	/** Enregistre un échec d'envoi : nouvel essai plus tard, ou `dead` après 5 échecs. */
	async markFailed(id: string, error: string, now: Date = new Date()): Promise<void> {
		await this.#db.transaction().execute(async (trx) => {
			const row = await trx
				.selectFrom('reminders')
				.select('attempts')
				.where('id', '=', id)
				.where('status', '=', 'processing')
				.forUpdate()
				.executeTakeFirst()
			if (row === undefined) {
				return
			}
			const attempts = row.attempts + 1
			const plan = computeReminderRetry(attempts, now)
			await trx
				.updateTable('reminders')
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
