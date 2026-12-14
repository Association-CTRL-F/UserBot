import type { Generated } from 'kysely'

export type SchemaMigrationsTable = {
	/** INT UNSIGNED : renvoyé en nombre. */
	version: number
	name: string
	applied_at: Generated<Date>
}
