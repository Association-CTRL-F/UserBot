import { withTransaction } from '../core/database.js'

export class GiveawayRepository {
	constructor(pool) {
		this.pool = pool
	}

	async list(guildId, statuses = null) {
		let sql = 'SELECT * FROM giveaways WHERE guild_id = ?'
		const params = [guildId]
		if (statuses?.length) {
			sql += ` AND status IN (${statuses.map(() => '?').join(',')})`
			params.push(...statuses)
		}
		sql += ' ORDER BY created_at DESC'
		const [rows] = await this.pool.execute(sql, params)
		return rows
	}

	async get(id, guildId) {
		const [rows] = await this.pool.execute(
			'SELECT * FROM giveaways WHERE id = ? AND guild_id = ?',
			[id, guildId],
		)
		return rows[0] || null
	}

	async createDraft({ guildId, prize, winnerCount, channelId, durationMs, hostUserId }) {
		const [result] = await this.pool.execute(
			`INSERT INTO giveaways
			 (guild_id, prize, winner_count, channel_id, duration_ms, host_user_id, status, excluded_user_ids)
			 VALUES (?, ?, ?, ?, ?, ?, 'draft', JSON_ARRAY())`,
			[guildId, prize, winnerCount, channelId, durationMs, hostUserId],
		)
		return result.insertId
	}

	async updateDraft({ id, guildId, prize, winnerCount, channelId, durationMs }) {
		const [result] = await this.pool.execute(
			`UPDATE giveaways SET prize = ?, winner_count = ?, channel_id = ?, duration_ms = ?,
			 updated_at = CURRENT_TIMESTAMP(3) WHERE id = ? AND guild_id = ? AND status = 'draft'`,
			[prize, winnerCount, channelId, durationMs, id, guildId],
		)
		return result.affectedRows === 1
	}

	async start({ id, guildId, messageId, startsAt, endsAt }) {
		const [result] = await this.pool.execute(
			`UPDATE giveaways SET message_id = ?, starts_at = ?, ends_at = ?, status = 'running',
			 failure_reason = NULL, updated_at = CURRENT_TIMESTAMP(3)
			 WHERE id = ? AND guild_id = ? AND status IN ('draft', 'scheduled')`,
			[messageId, startsAt, endsAt, id, guildId],
		)
		return result.affectedRows === 1
	}

	async deleteDraft(id, guildId) {
		const [result] = await this.pool.execute(
			`DELETE FROM giveaways WHERE id = ? AND guild_id = ? AND status = 'draft'`,
			[id, guildId],
		)
		return result.affectedRows === 1
	}

	async claimDue(limit = 10) {
		return withTransaction(this.pool, async (connection) => {
			await connection.query(
				`UPDATE giveaways SET status = 'failed',
				 failure_reason = 'Tirage interrompu : vérification ou reroll manuel requis',
				 updated_at = CURRENT_TIMESTAMP(3)
				 WHERE status = 'drawing' AND updated_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 15 MINUTE)`,
			)
			const [rows] = await connection.query(
				`SELECT * FROM giveaways WHERE status = 'running' AND ends_at <= UTC_TIMESTAMP(3)
				 ORDER BY ends_at ASC LIMIT ? FOR UPDATE`,
				[limit],
			)
			if (!rows.length) return []
			const ids = rows.map((row) => row.id)
			await connection.query(
				`UPDATE giveaways SET status = 'drawing', updated_at = CURRENT_TIMESTAMP(3)
				 WHERE id IN (${ids.map(() => '?').join(',')})`,
				ids,
			)
			return rows
		})
	}

	async finish(id, winners, excludedUserIds) {
		await withTransaction(this.pool, async (connection) => {
			await connection.execute(
				`UPDATE giveaways SET status = 'ended', excluded_user_ids = ?, drawn_at = CURRENT_TIMESTAMP(3),
				 updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
				[JSON.stringify(excludedUserIds), id],
			)
			for (const [position, user] of winners.entries()) {
				await connection.execute(
					`INSERT INTO giveaway_winners (giveaway_id, user_id, position) VALUES (?, ?, ?)
					 ON DUPLICATE KEY UPDATE position = VALUES(position)`,
					[id, user.id, position + 1],
				)
			}
		})
	}

	async fail(id, error) {
		await this.pool.execute(
			`UPDATE giveaways SET status = 'failed', failure_reason = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE id = ?`,
			[String(error).slice(0, 1000), id],
		)
	}

	async cancel(id, guildId) {
		const [result] = await this.pool.execute(
			`UPDATE giveaways SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP(3)
			 WHERE id = ? AND guild_id = ? AND status IN ('draft', 'scheduled', 'running')`,
			[id, guildId],
		)
		return result.affectedRows === 1
	}
}
