import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'

/**
 * Premier nom ou alias de `triggers` déjà utilisé par une autre commande du serveur
 * (`exceptCommandId` : la commande en cours de modification, ignorée), sinon `null`.
 */
export async function findTriggerConflict(
	db: Kysely<UserbotDatabase>,
	guildId: string,
	triggers: readonly string[],
	exceptCommandId: string | null,
): Promise<string | null> {
	const rows = await db
		.selectFrom('custom_command_triggers')
		.select(['command_id', 'trigger_name'])
		.where('guild_id', '=', guildId)
		.where('trigger_name', 'in', triggers)
		.execute()
	const conflict = rows.find((row) => row.command_id !== exceptCommandId)
	return conflict?.trigger_name ?? null
}
