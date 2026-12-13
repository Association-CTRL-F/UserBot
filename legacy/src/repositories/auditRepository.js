export class AuditRepository {
	constructor(pool) {
		this.pool = pool
	}

	async record({
		guildId = null,
		actorUserId = null,
		eventType,
		targetType = null,
		targetId = null,
		correlationId = null,
		payload = null,
	}) {
		await this.pool.execute(
			`INSERT INTO audit_events
			 (guild_id, actor_user_id, event_type, target_type, target_id, correlation_id, payload)
			 VALUES (?, ?, ?, ?, ?, ?, ?)`,
			[
				guildId,
				actorUserId,
				eventType,
				targetType,
				targetId,
				correlationId,
				payload === null ? null : JSON.stringify(payload),
			],
		)
	}
}
