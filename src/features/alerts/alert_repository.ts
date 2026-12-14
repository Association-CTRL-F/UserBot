import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'

/** Identifiant de serveur des alertes globales (valables sur tous les serveurs). */
const GLOBAL_GUILD_ID = '0'

export type Alert = {
	readonly id: string
	readonly userId: string
	readonly triggerText: string
	readonly cooldownSeconds: number
}

export class AlertRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Alertes actives du serveur, alertes globales comprises. */
	async listActive(guildId: string): Promise<readonly Alert[]> {
		const rows = await this.#db
			.selectFrom('user_alerts')
			.select(['id', 'user_id', 'trigger_text', 'cooldown_seconds'])
			.where('guild_id', 'in', [guildId, GLOBAL_GUILD_ID])
			.where('is_active', '=', 1)
			.execute()
		return rows.map((row) => ({
			id: row.id,
			userId: row.user_id,
			triggerText: row.trigger_text,
			cooldownSeconds: row.cooldown_seconds,
		}))
	}
}
