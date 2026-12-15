import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../database/userbot_database.ts'
import type {
	ConfigOverride,
	ConfigOverrideChanges,
	ConfigOverrideSource,
} from './config_override.ts'

/** Surcharges de configuration stockées dans la table `guild_config_overrides`. */
export class ConfigOverrideRepository implements ConfigOverrideSource {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async list(guildId: string): Promise<readonly ConfigOverride[]> {
		const rows = await this.#db
			.selectFrom('guild_config_overrides')
			.select(['setting_key', 'value_json', 'updated_by_user_id', 'updated_at'])
			.where('guild_id', '=', guildId)
			.orderBy('setting_key')
			.execute()
		return rows.map((row) => {
			// Colonne contrôlée par CHECK (json_valid) ; la valeur est validée par le schéma ensuite.
			const value: unknown = JSON.parse(row.value_json)
			return {
				key: row.setting_key,
				value,
				updatedBy: row.updated_by_user_id,
				updatedAt: row.updated_at,
			}
		})
	}

	/** Applique ajouts, modifications et suppressions en une seule transaction. */
	async save(
		guildId: string,
		changes: Readonly<ConfigOverrideChanges>,
		actorId: string | null,
		at: Date,
	): Promise<void> {
		await this.#db.transaction().execute(async (trx) => {
			if (changes.deletes.length > 0) {
				await trx
					.deleteFrom('guild_config_overrides')
					.where('guild_id', '=', guildId)
					.where('setting_key', 'in', changes.deletes)
					.execute()
			}
			for (const [key, value] of changes.upserts) {
				const valueJson = JSON.stringify(value)
				await trx
					.insertInto('guild_config_overrides')
					.values({
						guild_id: guildId,
						setting_key: key,
						value_json: valueJson,
						updated_by_user_id: actorId,
						updated_at: at,
					})
					.onDuplicateKeyUpdate({
						value_json: valueJson,
						updated_by_user_id: actorId,
						updated_at: at,
					})
					.execute()
			}
		})
	}
}
