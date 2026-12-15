import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { InvalidEnvironmentError } from './invalid_environment_error.ts'
import { loadEnv } from './load_env.ts'

function createRawEnv(
	overrides: Readonly<Record<string, string | undefined>> = {},
): Record<string, string | undefined> {
	return {
		DISCORD_TOKEN: 'token',
		DB_HOST: '127.0.0.1',
		DB_USER: 'userbot',
		DB_PASS: 'secret',
		DB_NAME_USERBOT: 'userbot',
		DB_NAME_MODERATION: 'moderation',
		DB_NAME_URLS_API: 'urls_api',
		...overrides,
	}
}

describe('loadEnv', () => {
	test('applique les valeurs par défaut', () => {
		const env = loadEnv(createRawEnv())
		assert.equal(env.DB_PORT, 3306)
		assert.equal(env.DB_POOL_SIZE, 10)
		assert.equal(env.CONFIG_PATH, './config/env/config.json')
		assert.equal(env.HEALTH_PORT, 3000)
		assert.equal(env.HEALTH_ERROR_THRESHOLD, 5)
		assert.equal(env.HEALTH_ERROR_WINDOW_MINUTES, 15)
		assert.equal(env.SCHEDULER_INTERVAL_MS, 10_000)
		assert.equal(env.LOG_LEVEL, 'info')
		assert.equal(env.LOG_PRETTY, false)
		assert.equal(env.AUDIT_RETENTION_DAYS, 180)
		assert.equal(env.TASK_HISTORY_RETENTION_DAYS, 90)
	})

	test('convertit les nombres et booléens issus de chaînes', () => {
		const env = loadEnv(createRawEnv({ DB_PORT: '3307', LOG_PRETTY: 'true' }))
		assert.equal(env.DB_PORT, 3307)
		assert.equal(env.LOG_PRETTY, true)
	})

	test('liste toutes les variables obligatoires manquantes', () => {
		assert.throws(
			() => loadEnv({}),
			(error: unknown) =>
				error instanceof InvalidEnvironmentError &&
				['DISCORD_TOKEN', 'DB_HOST', 'DB_USER', 'DB_PASS', 'DB_NAME_USERBOT'].every(
					(name) => error.message.includes(name),
				),
		)
	})

	test('accepte un DB_PASS vide mais pas absent', () => {
		assert.equal(loadEnv(createRawEnv({ DB_PASS: '' })).DB_PASS, '')
		assert.throws(() => loadEnv(createRawEnv({ DB_PASS: undefined })), InvalidEnvironmentError)
	})

	test('refuse des noms de bases identiques', () => {
		assert.throws(
			() => loadEnv(createRawEnv({ DB_NAME_MODERATION: 'userbot' })),
			InvalidEnvironmentError,
		)
	})
})
