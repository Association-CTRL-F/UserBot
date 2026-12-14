import type { Kysely } from 'kysely'
import type { UrlsApiDatabase } from '../../core/database/urls_api_database.ts'

export type ApiKey = {
	readonly key: string
	/** JSON sérialisé tel que stocké (à valider avec `parseKeyPermissions`). */
	readonly rawPermissions: string | null
}

/** Clés d'API du raccourcisseur d'URL (base externe urls_api, en lecture seule). */
export class ApiKeyRepository {
	readonly #db: Kysely<UrlsApiDatabase>

	constructor(db: Kysely<UrlsApiDatabase>) {
		this.#db = db
	}

	/** Clé d'API d'un membre, ou `null` s'il n'en a pas. */
	async findByDiscordId(discordId: string): Promise<ApiKey | null> {
		const row = await this.#db
			.selectFrom('keys')
			.select(['key', 'permissions'])
			.where('discord_id', '=', discordId)
			.limit(1)
			.executeTakeFirst()
		return row === undefined ? null : { key: row.key, rawPermissions: row.permissions }
	}
}
