import { sql } from 'kysely'
import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'

export type CustomCommand = {
	readonly id: string
	readonly name: string
	readonly isActive: boolean
	readonly content: string
	readonly buttonLabel: string | null
	readonly buttonUrl: string | null
	/** Nom principal et alias, en minuscules. */
	readonly triggers: readonly string[]
}

export class CustomCommandRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Commande du serveur appelée par ce nom ou cet alias (`trigger` en minuscules). */
	async findByTrigger(guildId: string, trigger: string): Promise<CustomCommand | null> {
		const row = await this.#db
			.selectFrom('custom_command_triggers as t')
			.innerJoin('custom_commands as c', 'c.id', 't.command_id')
			.select([
				'c.id',
				'c.command_name',
				'c.is_active',
				'c.content',
				'c.button_label',
				'c.button_url',
			])
			.where('t.guild_id', '=', guildId)
			.where('t.trigger_name', '=', trigger)
			.executeTakeFirst()
		if (row === undefined) {
			return null
		}
		const triggerRows = await this.#db
			.selectFrom('custom_command_triggers')
			.select('trigger_name')
			.where('command_id', '=', row.id)
			.orderBy('is_primary', 'desc')
			.orderBy('trigger_name')
			.execute()
		return {
			id: row.id,
			name: row.command_name,
			isActive: row.is_active === 1,
			content: row.content,
			buttonLabel: row.button_label,
			buttonUrl: row.button_url,
			triggers: triggerRows.map((triggerRow) => triggerRow.trigger_name),
		}
	}

	async incrementUseCount(commandId: string): Promise<void> {
		await this.#db
			.updateTable('custom_commands')
			.set({ use_count: sql<string>`use_count + 1` })
			.where('id', '=', commandId)
			.execute()
	}
}
