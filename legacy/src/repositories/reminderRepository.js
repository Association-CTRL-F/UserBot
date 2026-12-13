import { withTransaction } from '../core/database.js'

export class ReminderRepository {
	constructor(pool) {
		this.pool = pool
	}

	async listByUser(guildId, userId) {
		const [rows] = await this.pool.execute(
			`SELECT id, content, due_at, channel_id, delivery_type, recurrence_seconds, status, last_error
			 FROM reminders
			 WHERE guild_id = ? AND user_id = ? AND status IN ('pending', 'processing', 'failed')
			 ORDER BY due_at ASC`,
			[guildId, userId],
		)
		return rows
	}

	async getOwned(id, guildId, userId) {
		const [rows] = await this.pool.execute(
			'SELECT * FROM reminders WHERE id = ? AND guild_id = ? AND user_id = ?',
			[id, guildId, userId],
		)
		return rows[0] || null
	}

	async create({
		guildId,
		userId,
		channelId,
		content,
		dueAt,
		privateDelivery,
		recurrenceSeconds = null,
	}) {
		const [result] = await this.pool.execute(
			`INSERT INTO reminders
			 (guild_id, user_id, channel_id, content, due_at, delivery_type, recurrence_seconds, status, attempts, next_attempt_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?)`,
			[
				guildId,
				userId,
				channelId,
				content,
				dueAt,
				privateDelivery ? 'dm' : 'channel',
				recurrenceSeconds,
				dueAt,
			],
		)
		return result.insertId
	}

	async updateOwned({
		id,
		guildId,
		userId,
		channelId,
		content,
		dueAt,
		privateDelivery,
		recurrenceSeconds = null,
	}) {
		const [result] = await this.pool.execute(
			`UPDATE reminders
			 SET channel_id = ?, content = ?, due_at = ?, delivery_type = ?, recurrence_seconds = ?, status = 'pending',
			     attempts = 0, next_attempt_at = ?, last_error = NULL, sent_at = NULL, updated_at = CURRENT_TIMESTAMP(3)
			 WHERE id = ? AND guild_id = ? AND user_id = ?`,
			[
				channelId,
				content,
				dueAt,
				privateDelivery ? 'dm' : 'channel',
				recurrenceSeconds,
				dueAt,
				id,
				guildId,
				userId,
			],
		)
		return result.affectedRows === 1
	}

	async deleteOwned(id, guildId, userId) {
		const [result] = await this.pool.execute(
			'DELETE FROM reminders WHERE id = ? AND guild_id = ? AND user_id = ?',
			[id, guildId, userId],
		)
		return result.affectedRows === 1
	}

	async claimDue(limit = 25) {
		return withTransaction(this.pool, async (connection) => {
			await connection.query(
				`UPDATE reminders SET status = 'failed', next_attempt_at = UTC_TIMESTAMP(3),
				 last_error = 'Reprise après interruption du worker', updated_at = CURRENT_TIMESTAMP(3)
				 WHERE status = 'processing' AND updated_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 15 MINUTE)`,
			)
			const [rows] = await connection.query(
				`SELECT * FROM reminders
				 WHERE status IN ('pending', 'failed')
				   AND due_at <= UTC_TIMESTAMP(3)
				   AND (next_attempt_at IS NULL OR next_attempt_at <= UTC_TIMESTAMP(3))
				 ORDER BY due_at ASC
				 LIMIT ?
				 FOR UPDATE`,
				[limit],
			)
			if (!rows.length) return []
			const ids = rows.map((row) => row.id)
			await connection.query(
				`UPDATE reminders SET status = 'processing', updated_at = CURRENT_TIMESTAMP(3)
				 WHERE id IN (${ids.map(() => '?').join(',')})`,
				ids,
			)
			return rows
		})
	}

	async markSent(id, recurrenceSeconds = null) {
		if (recurrenceSeconds && recurrenceSeconds > 0) {
			await this.pool.execute(
				`UPDATE reminders SET status = 'pending', due_at = DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? SECOND),
				 next_attempt_at = DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? SECOND), attempts = 0, sent_at = CURRENT_TIMESTAMP(3),
				 last_error = NULL, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
				[recurrenceSeconds, recurrenceSeconds, id],
			)
			return
		}
		await this.pool.execute(
			`UPDATE reminders SET status = 'sent', sent_at = CURRENT_TIMESTAMP(3), last_error = NULL,
			 updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
			[id],
		)
	}

	async markFailed(id, error, attempts) {
		const retryMinutes = Math.min(60, 2 ** Math.min(attempts, 6))
		const terminal = attempts >= 5
		await this.pool.execute(
			`UPDATE reminders
			 SET status = ?, attempts = ?, last_error = ?,
			     next_attempt_at = IF(?, NULL, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? MINUTE)),
			     updated_at = CURRENT_TIMESTAMP(3)
			 WHERE id = ?`,
			[
				terminal ? 'dead' : 'failed',
				attempts,
				String(error).slice(0, 1000),
				terminal ? 1 : 0,
				retryMinutes,
				id,
			],
		)
	}
}
