import type { Kysely } from 'kysely'
import { MIN_SCHEMA_VERSION } from './min_schema_version.ts'
import { readSchemaVersion } from './read_schema_version.ts'
import { SchemaVersionError } from './schema_version_error.ts'
import type { UserbotDatabase } from './userbot_database.ts'

function isMissingTable(error: unknown): boolean {
	return (
		typeof error === 'object' &&
		error !== null &&
		'code' in error &&
		error.code === 'ER_NO_SUCH_TABLE'
	)
}

export async function assertSchemaVersion(db: Kysely<UserbotDatabase>): Promise<void> {
	let version: number
	try {
		version = await readSchemaVersion(db)
	} catch (error) {
		if (isMissingTable(error)) {
			throw new SchemaVersionError(
				'La table schema_migrations est absente : installe la base avec config/BDD/userbot.sql avant de démarrer le bot',
				{ cause: error },
			)
		}
		throw error
	}
	if (version < MIN_SCHEMA_VERSION) {
		throw new SchemaVersionError(
			`Schéma SQL trop ancien (v${version}) : exécute config/BDD/migrate.sql (version minimale attendue v${MIN_SCHEMA_VERSION})`,
		)
	}
}
