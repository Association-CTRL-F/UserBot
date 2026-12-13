import { withTransaction } from '../core/database.js'

export class MuteRepository {
	constructor(pool) {
		this.pool = pool
	}

	async upsert({ guildId, userId, moderatorUserId, reason, startsAt, endsAt }) {
		await this.pool.execute(
			`INSERT INTO moderation_mutes
			 (guild_id, user_id, moderator_user_id, reason, starts_at, ends_at, status)
			 VALUES (?, ?, ?, ?, ?, ?, 'active')
			 ON DUPLICATE KEY UPDATE moderator_user_id = VALUES(moderator_user_id), reason = VALUES(reason),
			 starts_at = VALUES(starts_at), ends_at = VALUES(ends_at), status = 'active', updated_at = CURRENT_TIMESTAMP(3)`,
			[guildId, userId, moderatorUserId, reason, startsAt, endsAt],
		)
	}

	async findActive(guildId, userId) {
		const [rows] = await this.pool.execute(
			`SELECT * FROM moderation_mutes WHERE guild_id = ? AND user_id = ? AND status = 'active' LIMIT 1`,
			[guildId, userId],
		)
		return rows[0] || null
	}

	async revoke(guildId, userId, status = 'revoked') {
		const [result] = await this.pool.execute(
			`UPDATE moderation_mutes SET status = ?, updated_at = CURRENT_TIMESTAMP(3)
			 WHERE guild_id = ? AND user_id = ? AND status = 'active'`,
			[status, guildId, userId],
		)
		return result.affectedRows > 0
	}

	async claimExpired(limit = 25) {
		return withTransaction(this.pool, async (connection) => {
			await connection.query(
				`UPDATE moderation_mutes SET status = 'active',
				 last_error = 'Reprise après interruption du worker', updated_at = CURRENT_TIMESTAMP(3)
				 WHERE status = 'processing' AND updated_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 15 MINUTE)`,
			)
			const [rows] = await connection.query(
				`SELECT * FROM moderation_mutes
				 WHERE status = 'active' AND ends_at <= UTC_TIMESTAMP(3)
				 ORDER BY ends_at ASC LIMIT ? FOR UPDATE`,
				[limit],
			)
			if (!rows.length) return []
			const ids = rows.map((row) => row.id)
			await connection.query(
				`UPDATE moderation_mutes SET status = 'processing', updated_at = CURRENT_TIMESTAMP(3)
				 WHERE id IN (${ids.map(() => '?').join(',')})`,
				ids,
			)
			return rows
		})
	}

	async markExpired(id) {
		await this.pool.execute(
			`UPDATE moderation_mutes SET status = 'expired', updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
			[id],
		)
	}

	async restoreActive(id, error) {
		await this.pool.execute(
			`UPDATE moderation_mutes SET status = 'active', last_error = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
			[String(error).slice(0, 1000), id],
		)
	}
}
