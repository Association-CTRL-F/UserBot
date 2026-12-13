import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../database/userbot_database.ts'

export type AuditRecord = {
	readonly guildId?: string | null
	readonly actorUserId: string | null
	readonly eventType: string
	readonly targetType: string | null
	readonly targetId: string | null
	readonly correlationId: string | null
	readonly payload?: Readonly<Record<string, unknown>> | null
}

export class AuditRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async record(entry: Readonly<AuditRecord>): Promise<void> {
		await this.#db
			.insertInto('audit_events')
			.values({
				guild_id: entry.guildId ?? null,
				actor_user_id: entry.actorUserId,
				event_type: entry.eventType,
				target_type: entry.targetType,
				target_id: entry.targetId,
				correlation_id: entry.correlationId,
				payload: entry.payload ? JSON.stringify(entry.payload) : null,
			})
			.execute()
	}
}
