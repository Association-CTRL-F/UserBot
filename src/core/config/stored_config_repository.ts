import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../database/userbot_database.ts'
import type { StoredConfig, StoredConfigSource } from './stored_config.ts'

/** Configuration du serveur enregistrée par /setup, dans la table `guild_config`. */
export class StoredConfigRepository implements StoredConfigSource {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async find(guildId: string): Promise<StoredConfig | null> {
		const row = await this.#db
			.selectFrom('guild_config')
			.select(['config_json', 'updated_by_user_id', 'updated_at'])
			.where('guild_id', '=', guildId)
			.executeTakeFirst()
		if (row === undefined) {
			return null
		}
		// Colonne contrôlée par CHECK (json_valid) ; le contenu est validé par le schéma ensuite.
		const config: unknown = JSON.parse(row.config_json)
		return { config, updatedBy: row.updated_by_user_id, updatedAt: row.updated_at }
	}

	async save(guildId: string, config: unknown, actorId: string | null, at: Date): Promise<void> {
		const configJson = JSON.stringify(config)
		await this.#db
			.insertInto('guild_config')
			.values({
				guild_id: guildId,
				config_json: configJson,
				updated_by_user_id: actorId,
				updated_at: at,
			})
			.onDuplicateKeyUpdate({
				config_json: configJson,
				updated_by_user_id: actorId,
				updated_at: at,
			})
			.execute()
	}

	async remove(guildId: string): Promise<void> {
		await this.#db.deleteFrom('guild_config').where('guild_id', '=', guildId).execute()
	}
}
