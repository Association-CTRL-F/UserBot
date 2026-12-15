import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { Env } from '../config/env_schema.ts'
import type { ModerationDatabase } from './moderation_database.ts'
import type { UrlsApiDatabase } from './urls_api_database.ts'
import type { UserbotDatabase } from './userbot_database.ts'

export type Databases = {
	readonly userbot: Kysely<UserbotDatabase>
	readonly moderation: Kysely<ModerationDatabase>
	readonly urlsApi: Kysely<UrlsApiDatabase>
	/** Ferme les trois pools de connexions. */
	readonly destroyAll: () => Promise<void>
}

function createDatabase<TDatabase>(env: Readonly<Env>, database: string): Kysely<TDatabase> {
	return new Kysely<TDatabase>({
		dialect: new MysqlDialect({
			pool: createPool({
				host: env.DB_HOST,
				port: env.DB_PORT,
				user: env.DB_USER,
				password: env.DB_PASS,
				database,
				connectionLimit: env.DB_POOL_SIZE,
				maxIdle: env.DB_POOL_SIZE,
				idleTimeout: 60_000,
				waitForConnections: true,
				queueLimit: 0,
				enableKeepAlive: true,
				keepAliveInitialDelay: 0,
				charset: 'utf8mb4',
				timezone: 'Z',
				supportBigNumbers: true,
				bigNumberStrings: true,
				dateStrings: false,
				decimalNumbers: true,
				// MariaDB ≥ 10.5 signale les colonnes JSON : sans cette option, mysql2 les renvoie déjà
				// décodées (objet) alors que le code attend une chaîne à valider avec Zod.
				jsonStrings: true,
			}),
			onCreateConnection: async (connection) => {
				// Toutes les sessions travaillent en UTC, quel que soit le fuseau du serveur SQL.
				await connection.executeQuery(CompiledQuery.raw("SET time_zone = '+00:00'"))
			},
		}),
	})
}

export function createDatabases(env: Readonly<Env>): Databases {
	const userbot = createDatabase<UserbotDatabase>(env, env.DB_NAME_USERBOT)
	const moderation = createDatabase<ModerationDatabase>(env, env.DB_NAME_MODERATION)
	const urlsApi = createDatabase<UrlsApiDatabase>(env, env.DB_NAME_URLS_API)
	return {
		userbot,
		moderation,
		urlsApi,
		destroyAll: async () => {
			await Promise.allSettled([userbot.destroy(), moderation.destroy(), urlsApi.destroy()])
		},
	}
}
