import { sql } from 'kysely'
import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { isDuplicateEntryError } from '../../shared/is_duplicate_entry_error.ts'
import type { CustomCommand } from './custom_command.ts'
import type { CustomCommandFields } from './custom_command_fields.ts'
import { CustomCommandTriggerConflictError } from './custom_command_trigger_conflict_error.ts'
import { findTriggerConflict } from './find_trigger_conflict.ts'
import { CUSTOM_COMMAND_COLUMNS, hydrateCustomCommands } from './hydrate_custom_commands.ts'

export type CreateCustomCommandInput = CustomCommandFields & {
	readonly guildId: string
	readonly createdBy: string
	readonly isActive: boolean
}

export type UpdateCustomCommandInput = CustomCommandFields & {
	readonly updatedBy: string
}

export type CustomCommandSummary = {
	readonly name: string
	readonly isActive: boolean
}

function allTriggers(fields: Readonly<CustomCommandFields>): string[] {
	return [fields.name, ...fields.aliases]
}

export class CustomCommandRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async #findOne(
		guildId: string,
		trigger: string,
		primaryOnly: boolean,
	): Promise<CustomCommand | null> {
		let query = this.#db
			.selectFrom('custom_command_triggers as t')
			.innerJoin('custom_commands as c', 'c.id', 't.command_id')
			.select(CUSTOM_COMMAND_COLUMNS.map((column) => `c.${column}` as const))
			.where('t.guild_id', '=', guildId)
			.where('t.trigger_name', '=', trigger)
		if (primaryOnly) {
			query = query.where('t.is_primary', '=', 1)
		}
		const row = await query.executeTakeFirst()
		return row === undefined
			? null
			: ((await hydrateCustomCommands(this.#db, [row]))[0] ?? null)
	}

	/** Commande du serveur appelée par ce nom ou cet alias (`trigger` en minuscules). */
	findByTrigger(guildId: string, trigger: string): Promise<CustomCommand | null> {
		return this.#findOne(guildId, trigger, false)
	}

	/** Commande du serveur portant ce nom principal (`name` en minuscules), alias exclus. */
	findByName(guildId: string, name: string): Promise<CustomCommand | null> {
		return this.#findOne(guildId, name, true)
	}

	async getById(id: string): Promise<CustomCommand | null> {
		const row = await this.#db
			.selectFrom('custom_commands')
			.select(CUSTOM_COMMAND_COLUMNS)
			.where('id', '=', id)
			.executeTakeFirst()
		return row === undefined
			? null
			: ((await hydrateCustomCommands(this.#db, [row]))[0] ?? null)
	}

	/** Nom et état de toutes les commandes du serveur, triées par nom (autocomplétion). */
	async listSummaries(guildId: string): Promise<CustomCommandSummary[]> {
		const rows = await this.#db
			.selectFrom('custom_commands')
			.select(['command_name', 'is_active'])
			.where('guild_id', '=', guildId)
			.orderBy('command_name')
			.execute()
		return rows.map((row) => ({ name: row.command_name, isActive: row.is_active === 1 }))
	}

	/** Commandes actives du serveur, triées par nom. */
	async listActive(guildId: string): Promise<CustomCommand[]> {
		const rows = await this.#db
			.selectFrom('custom_commands')
			.select(CUSTOM_COMMAND_COLUMNS)
			.where('guild_id', '=', guildId)
			.where('is_active', '=', 1)
			.orderBy('command_name')
			.execute()
		return hydrateCustomCommands(this.#db, rows)
	}

	/** Commandes actives du serveur, de la plus utilisée à la moins utilisée. */
	async listByUseCount(guildId: string): Promise<CustomCommand[]> {
		const rows = await this.#db
			.selectFrom('custom_commands')
			.select(CUSTOM_COMMAND_COLUMNS)
			.where('guild_id', '=', guildId)
			.where('is_active', '=', 1)
			.orderBy('use_count', 'desc')
			.orderBy('command_name')
			.execute()
		return hydrateCustomCommands(this.#db, rows)
	}

	/** Crée la commande ; lève `CustomCommandTriggerConflictError` si un nom ou alias est pris. */
	async create(input: Readonly<CreateCustomCommandInput>): Promise<string> {
		const triggers = allTriggers(input)
		try {
			return await this.#db.transaction().execute(async (trx) => {
				const conflict = await findTriggerConflict(trx, input.guildId, triggers, null)
				if (conflict !== null) {
					throw new CustomCommandTriggerConflictError(conflict)
				}
				const result = await trx
					.insertInto('custom_commands')
					.values({
						guild_id: input.guildId,
						command_name: input.name,
						is_active: input.isActive ? 1 : 0,
						content: input.content,
						button_label: input.buttonLabel,
						button_url: input.buttonUrl,
						created_by: input.createdBy,
					})
					.executeTakeFirstOrThrow()
				const id = String(result.insertId)
				await this.#replaceTriggers(trx, input.guildId, id, input)
				return id
			})
		} catch (error) {
			throw await this.#translateDuplicate(error, input.guildId, triggers, null)
		}
	}

	/**
	 * Met à jour la commande et remplace ses noms/alias, sans toucher à son activation ;
	 * `false` si elle n'existe plus.
	 */
	async update(id: string, input: Readonly<UpdateCustomCommandInput>): Promise<boolean> {
		const triggers = allTriggers(input)
		let guildId = ''
		try {
			return await this.#db.transaction().execute(async (trx) => {
				const current = await trx
					.selectFrom('custom_commands')
					.select('guild_id')
					.where('id', '=', id)
					.forUpdate()
					.executeTakeFirst()
				if (current === undefined) {
					return false
				}
				guildId = current.guild_id
				const conflict = await findTriggerConflict(trx, guildId, triggers, id)
				if (conflict !== null) {
					throw new CustomCommandTriggerConflictError(conflict)
				}
				await trx
					.updateTable('custom_commands')
					.set({
						command_name: input.name,
						content: input.content,
						button_label: input.buttonLabel,
						button_url: input.buttonUrl,
						updated_by: input.updatedBy,
						updated_at: new Date(),
					})
					.where('id', '=', id)
					.execute()
				await trx
					.deleteFrom('custom_command_triggers')
					.where('command_id', '=', id)
					.execute()
				await this.#replaceTriggers(trx, guildId, id, input)
				return true
			})
		} catch (error) {
			throw await this.#translateDuplicate(error, guildId, triggers, id)
		}
	}

	/** Active ou désactive la commande ; `false` si elle n'existe plus. */
	async setActive(id: string, isActive: boolean, updatedBy: string): Promise<boolean> {
		const result = await this.#db
			.updateTable('custom_commands')
			.set({ is_active: isActive ? 1 : 0, updated_by: updatedBy, updated_at: new Date() })
			.where('id', '=', id)
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Supprime la commande (ses noms et alias suivent en cascade) ; `false` si absente. */
	async delete(id: string): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('custom_commands')
			.where('id', '=', id)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	async incrementUseCount(commandId: string): Promise<void> {
		await this.#db
			.updateTable('custom_commands')
			.set({ use_count: sql<string>`use_count + 1` })
			.where('id', '=', commandId)
			.execute()
	}

	async #replaceTriggers(
		trx: Kysely<UserbotDatabase>,
		guildId: string,
		commandId: string,
		fields: Readonly<CustomCommandFields>,
	): Promise<void> {
		await trx
			.insertInto('custom_command_triggers')
			.values(
				allTriggers(fields).map((trigger, index) => ({
					guild_id: guildId,
					command_id: commandId,
					trigger_name: trigger,
					is_primary: index === 0 ? 1 : 0,
				})),
			)
			.execute()
	}

	/** Filet de sécurité : une course entre deux écritures remonte comme un conflit nommé. */
	async #translateDuplicate(
		error: unknown,
		guildId: string,
		triggers: readonly string[],
		exceptCommandId: string | null,
	): Promise<unknown> {
		if (!isDuplicateEntryError(error)) {
			return error
		}
		const conflict = await findTriggerConflict(this.#db, guildId, triggers, exceptCommandId)
		return new CustomCommandTriggerConflictError(conflict ?? triggers[0] ?? '')
	}
}
