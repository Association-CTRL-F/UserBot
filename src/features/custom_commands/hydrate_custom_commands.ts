import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import type { CustomCommand } from './custom_command.ts'

/** Colonnes de `custom_commands` nécessaires pour construire une `CustomCommand`. */
export const CUSTOM_COMMAND_COLUMNS = [
	'id',
	'command_name',
	'is_active',
	'content',
	'button_label',
	'button_url',
	'created_by',
	'created_at',
	'updated_by',
	'updated_at',
	'use_count',
] as const

type CustomCommandRow = {
	readonly id: string
	readonly command_name: string
	readonly is_active: number
	readonly content: string
	readonly button_label: string | null
	readonly button_url: string | null
	readonly created_by: string
	readonly created_at: Date
	readonly updated_by: string | null
	readonly updated_at: Date | null
	readonly use_count: string
}

/** Transforme des lignes `custom_commands` en commandes, avec leurs noms et alias (une requête). */
export async function hydrateCustomCommands(
	db: Kysely<UserbotDatabase>,
	rows: readonly CustomCommandRow[],
): Promise<CustomCommand[]> {
	if (rows.length === 0) {
		return []
	}
	const triggerRows = await db
		.selectFrom('custom_command_triggers')
		.select(['command_id', 'trigger_name'])
		.where(
			'command_id',
			'in',
			rows.map((row) => row.id),
		)
		.orderBy('is_primary', 'desc')
		.orderBy('trigger_name')
		.execute()
	return rows.map((row) => ({
		id: row.id,
		name: row.command_name,
		isActive: row.is_active === 1,
		content: row.content,
		buttonLabel: row.button_label,
		buttonUrl: row.button_url,
		triggers: triggerRows
			.filter((triggerRow) => triggerRow.command_id === row.id)
			.map((triggerRow) => triggerRow.trigger_name),
		createdBy: row.created_by,
		createdAt: row.created_at,
		updatedBy: row.updated_by,
		updatedAt: row.updated_at,
		useCount: Number(row.use_count),
	}))
}
