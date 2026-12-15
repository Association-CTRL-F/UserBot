import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { TEMPLATE_KEYS } from '../../features/templates/template_keys.ts'
import { MIN_SCHEMA_VERSION } from './min_schema_version.ts'

const SQL_DIRECTORY = join(import.meta.dirname, '..', '..', '..', 'config', 'BDD')

async function readSql(name: string): Promise<string> {
	return readFile(join(SQL_DIRECTORY, name), 'utf8')
}

function recordedVersions(sql: string): readonly number[] {
	const inserts = sql.matchAll(/INSERT\s+(?:IGNORE\s+)?INTO\s+`?schema_migrations`?[^;]*?;/gi)
	return [...inserts].flatMap((insert) =>
		[...insert[0].matchAll(/\(\s*(\d+)\s*,\s*'/g)].map((match) => Number(match[1])),
	)
}

/** Version minimale exigée par migrate.sql (`SET @UB_BASELINE_VERSION = n`). */
function baselineVersion(sql: string): number {
	return Number(/SET\s+@UB_BASELINE_VERSION\s*=\s*(\d+)/i.exec(sql)?.[1] ?? Number.NaN)
}

function seededTemplateKeys(sql: string): readonly string[] {
	return [...sql.matchAll(/\('0',\s*'([A-Za-z0-9_]+)'/g)].map((match) => match[1] ?? '')
}

describe('fichiers SQL du schéma', () => {
	test('userbot.sql enregistre la version minimale exigée au démarrage', async () => {
		assert.deepEqual(recordedVersions(await readSql('userbot.sql')), [MIN_SCHEMA_VERSION])
	})

	test('migrate.sql mène à la version minimale exigée au démarrage', async () => {
		const sql = await readSql('migrate.sql')
		const baseline = baselineVersion(sql)
		const versions = recordedVersions(sql)
		assert.ok(Number.isInteger(baseline))
		assert.ok(versions.every((version) => version > baseline))
		assert.equal(Math.max(baseline, ...versions), MIN_SCHEMA_VERSION)
	})

	test('userbot.sql garde user_alerts.trigger_text en utf8mb4_bin', async () => {
		assert.match(
			await readSql('userbot.sql'),
			/`?trigger_text`? varchar\(255\) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL/i,
		)
	})

	test('chaque modèle semé existe dans template_keys.ts, dans les deux fichiers', async () => {
		const known = Object.keys(TEMPLATE_KEYS)
		const fresh = seededTemplateKeys(await readSql('userbot.sql'))
		const migration = seededTemplateKeys(await readSql('migrate.sql'))
		assert.ok(fresh.length > 0)
		assert.deepEqual([...fresh].sort(), [...migration].sort())
		assert.deepEqual(
			fresh.filter((key) => !known.includes(key)),
			[],
		)
	})
})
