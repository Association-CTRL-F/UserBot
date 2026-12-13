import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const walk = async (directory) => {
	const entries = await readdir(directory, { withFileTypes: true })
	const files = []

	for (const entry of entries) {
		const fullPath = path.join(directory, entry.name)
		if (entry.isDirectory()) files.push(...(await walk(fullPath)))
		else if (entry.isFile() && entry.name.endsWith('.js')) files.push(fullPath)
	}

	return files
}

test('le code applicatif ne requête plus les anciennes tables SQL', async () => {
	const files = await walk('./src')
	const forbidden =
		/\b(?:FROM|INTO|UPDATE|JOIN|DELETE\s+FROM)\s+`?(?:alerts|cf|commands|forms|mute|vocal|votes)`?\b/iu
	const offenders = []

	for (const file of files) {
		const source = await readFile(file, 'utf8')
		if (forbidden.test(source)) offenders.push(file)
	}

	assert.deepEqual(offenders, [])
})

test('la migration conserve les alertes qui diffèrent uniquement par leurs accents', async () => {
	const migration = await readFile('./config/BDD/migrate.sql', 'utf8')
	assert.match(
		migration,
		/trigger_text VARCHAR\(255\) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL/,
	)

	const dump = await readFile('./config/BDD/userbot.sql', 'utf8')
	assert.match(
		dump,
		/`trigger_text` varchar\(255\) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL/,
	)
})

test('le schéma de référence enregistre une version acceptée au démarrage', async () => {
	const dump = await readFile('./config/BDD/userbot.sql', 'utf8')
	const version = Number(dump.match(/INSERT INTO `schema_migrations`[^;]*?\((\d+),/)?.[1])
	assert.ok(version >= 2, `userbot.sql doit insérer une version >= 2 (trouvé : ${version})`)
})
