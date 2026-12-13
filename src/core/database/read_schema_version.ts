import type { Kysely } from 'kysely'
import type { UserbotDatabase } from './userbot_database.ts'

/** Lit la version courante du schéma userbot (0 si aucune migration n'est enregistrée). */
export async function readSchemaVersion(db: Kysely<UserbotDatabase>): Promise<number> {
	const row = await db
		.selectFrom('schema_migrations')
		.select((builder) => builder.fn.max('version').as('version'))
		.executeTakeFirst()
	return row?.version ?? 0
}
