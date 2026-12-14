import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { TEMPLATE_KEYS } from '../../features/templates/template_keys.ts'
import { MIN_SCHEMA_VERSION } from './min_schema_version.ts'

const SRC_DIRECTORY = join(import.meta.dirname, '..', '..')
const SQL_DIRECTORY = join(SRC_DIRECTORY, '..', 'config', 'BDD')
const REMOVED_TABLES = [
	'alerts',
	'cf',
	'commands',
	'forms',
	'mute',
	'vocal',
	'votes',
	'guild_settings',
	'cf_profiles',
]

async function readSql(name: string): Promise<string> {
	return readFile(join(SQL_DIRECTORY, name), 'utf8')
}

async function listSourceFiles(): Promise<readonly string[]> {
	const entries = await readdir(SRC_DIRECTORY, { recursive: true })
	return entries
		.filter((entry) => entry.endsWith('.ts') && !entry.endsWith('schema_files.spec.ts'))
		.map((entry) => join(SRC_DIRECTORY, entry))
}

function recordedVersions(sql: string): readonly number[] {
	const inserts = sql.matchAll(/INSERT\s+(?:IGNORE\s+)?INTO\s+`?schema_migrations`?[^;]*?;/gi)
	return [...inserts].flatMap((insert) =>
		[...insert[0].matchAll(/\(\s*(\d+)\s*,\s*'/g)].map((match) => Number(match[1])),
	)
}

function seededTemplateKeys(sql: string): readonly string[] {
	return [...sql.matchAll(/\('0',\s*'([A-Za-z0-9_]+)'/g)].map((match) => match[1] ?? '')
}

describe('fichiers SQL du schéma', () => {
	for (const file of ['userbot.sql', 'migrate.sql']) {
		test(`${file} enregistre la version minimale exigée au démarrage`, async () => {
			const versions = recordedVersions(await readSql(file))
			assert.equal(Math.max(...versions), MIN_SCHEMA_VERSION)
		})

		test(`${file} garde user_alerts.trigger_text en utf8mb4_bin`, async () => {
			assert.match(
				await readSql(file),
				/`?trigger_text`? varchar\(255\) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL/i,
			)
		})
	}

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

	test('le code applicatif ne requête aucune table supprimée ou legacy', async () => {
		const tables = REMOVED_TABLES.join('|')
		const rawSql = new RegExp(`\\b(?:FROM|INTO|UPDATE|JOIN)\\s+\`?(?:${tables})\`?\\b`, 'iu')
		const builder = new RegExp(
			`\\b(?:selectFrom|insertInto|updateTable|deleteFrom|innerJoin|leftJoin)\\(\\s*['"\`](?:${tables})\\b`,
			'u',
		)
		const offenders: string[] = []
		for (const file of await listSourceFiles()) {
			const source = await readFile(file, 'utf8')
			if (rawSql.test(source) || builder.test(source)) {
				offenders.push(file)
			}
		}
		assert.deepEqual(offenders, [])
	})
})
