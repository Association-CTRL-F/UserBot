import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'

/** Identifiant de serveur des modèles globaux par défaut. */
const GLOBAL_GUILD_ID = '0'

export type Template = {
	readonly key: string
	readonly content: string
	readonly updatedAt: Date | null
	/** Vrai quand le modèle vient des valeurs par défaut globales et non d'une surcharge du serveur. */
	readonly isGlobalDefault: boolean
}

export type UpsertTemplateInput = {
	readonly guildId: string
	readonly key: string
	readonly content: string
	readonly updatedBy: string | null
}

type TemplateRow = {
	readonly guild_id: string
	readonly template_key: string
	readonly content: string
	readonly updated_at: Date
}

function toTemplate(row: Readonly<TemplateRow>): Template {
	return {
		key: row.template_key,
		content: row.content,
		updatedAt: row.updated_at,
		isGlobalDefault: row.guild_id === GLOBAL_GUILD_ID,
	}
}

export class TemplateRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Modèle du serveur, ou à défaut le modèle global. */
	async get(guildId: string, key: string): Promise<Template | null> {
		const rows = await this.#db
			.selectFrom('message_templates')
			.select(['guild_id', 'template_key', 'content', 'updated_at'])
			.where('template_key', '=', key)
			.where('guild_id', 'in', [guildId, GLOBAL_GUILD_ID])
			.execute()
		const row = rows.find((candidate) => candidate.guild_id === guildId) ?? rows[0]
		return row ? toTemplate(row) : null
	}

	/** Tous les modèles applicables au serveur (surcharges incluses), triés par clé. */
	async list(guildId: string): Promise<readonly Template[]> {
		const rows = await this.#db
			.selectFrom('message_templates')
			.select(['guild_id', 'template_key', 'content', 'updated_at'])
			.where('guild_id', 'in', [guildId, GLOBAL_GUILD_ID])
			.execute()
		const merged = new Map<string, TemplateRow>()
		for (const row of rows) {
			const existing = merged.get(row.template_key)
			if (existing === undefined || row.guild_id !== GLOBAL_GUILD_ID) {
				merged.set(row.template_key, row)
			}
		}
		return [...merged.values()]
			.map(toTemplate)
			.sort((left, right) => left.key.localeCompare(right.key))
	}

	/** Crée ou remplace le modèle du serveur. */
	async upsert(input: Readonly<UpsertTemplateInput>): Promise<void> {
		await this.#db
			.insertInto('message_templates')
			.values({
				guild_id: input.guildId,
				template_key: input.key,
				content: input.content,
				updated_by: input.updatedBy,
			})
			.onDuplicateKeyUpdate({ content: input.content, updated_by: input.updatedBy })
			.execute()
	}

	/** Supprime la surcharge du serveur ; le modèle global n'est jamais supprimé. */
	async delete(guildId: string, key: string): Promise<boolean> {
		if (guildId === GLOBAL_GUILD_ID) {
			return false
		}
		const result = await this.#db
			.deleteFrom('message_templates')
			.where('guild_id', '=', guildId)
			.where('template_key', '=', key)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}
}
