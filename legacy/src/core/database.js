import mysql from 'mysql2/promise'
import { logger } from './logger.js'

const createPool = async ({ host, port, user, password, database, label }) => {
	const pool = mysql.createPool({
		host,
		port,
		user,
		password,
		database,
		waitForConnections: true,
		connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
		maxIdle: Number(process.env.DB_POOL_SIZE || 10),
		idleTimeout: 60_000,
		queueLimit: 0,
		enableKeepAlive: true,
		keepAliveInitialDelay: 0,
		charset: 'utf8mb4',
		timezone: 'Z',
		decimalNumbers: true,
		namedPlaceholders: false,
	})
	const connection = await pool.getConnection()
	try {
		await connection.ping()
	} finally {
		connection.release()
	}
	logger.info({ database, label }, 'Database pool connected')
	return pool
}

export const createDatabasePools = async () => {
	const common = {
		host: process.env.DB_HOST,
		port: Number(process.env.DB_PORT || 3306),
		user: process.env.DB_USER,
		password: process.env.DB_PASS,
	}

	const databaseNames = {
		userbot: process.env.DB_NAME_USERBOT,
		moderation: process.env.DB_NAME_MODERATION,
		urlsAPI: process.env.DB_NAME_URLS_API,
	}

	if (new Set(Object.values(databaseNames)).size !== 3) {
		throw new Error(
			'Les bases DB_NAME_USERBOT, DB_NAME_MODERATION et DB_NAME_URLS_API doivent être distinctes.',
		)
	}

	const userbot = await createPool({
		...common,
		database: databaseNames.userbot,
		label: 'userbot',
	})
	const moderation = await createPool({
		...common,
		database: databaseNames.moderation,
		label: 'moderation',
	})
	const urlsAPI = await createPool({
		...common,
		database: databaseNames.urlsAPI,
		label: 'urlsAPI',
	})

	return { userbot, moderation, urlsAPI }
}

export const withTransaction = async (pool, callback) => {
	const connection = await pool.getConnection()
	try {
		await connection.beginTransaction()
		const result = await callback(connection)
		await connection.commit()
		return result
	} catch (error) {
		await connection.rollback().catch(() => null)
		throw error
	} finally {
		connection.release()
	}
}

export const closeDatabasePools = async (pools) => {
	const unique = [...new Set(Object.values(pools || {}))]
	await Promise.allSettled(unique.map((pool) => pool?.end()))
}

export const assertSchemaVersion = async (pool, minimumVersion = 2) => {
	try {
		const [rows] = await pool.execute('SELECT MAX(version) AS version FROM schema_migrations')
		const version = Number(rows?.[0]?.version || 0)
		if (version < minimumVersion) {
			throw new Error(
				`Schéma SQL trop ancien (${version}). Version minimale attendue : ${minimumVersion}`,
			)
		}
	} catch (error) {
		if (error.code === 'ER_NO_SUCH_TABLE') {
			throw new Error('La migration SQL v2 doit être exécutée avant de démarrer le bot', {
				cause: error,
			})
		}
		throw error
	}
}
