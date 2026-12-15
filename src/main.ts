import { joinBanExpirationJob } from './features/join_ban/join_ban_expiration_job.ts'
import { reminderJob } from './features/reminders/reminder_job.ts'
import { giveawayJob } from './features/giveaways/giveaway_job.ts'
import type { Server } from 'node:http'
import packageJson from '../package.json' with { type: 'json' }
import { createAppCaches } from './app/app_caches.ts'
import { buildHandlerIndex } from './app/build_handler_index.ts'
import type { AppContext } from './app/app_context.ts'
import { createClient } from './app/create_client.ts'
import { registry } from './app/registry.ts'
import { RuntimeState } from './app/runtime_state.ts'
import { shutdown } from './app/shutdown.ts'
import { AuditRepository } from './core/audit/audit_repository.ts'
import { auditRetentionJob } from './core/audit/audit_retention_job.ts'
import { ConfigStore } from './core/config/config_store.ts'
import { loadEnv } from './core/config/load_env.ts'
import { StoredConfigRepository } from './core/config/stored_config_repository.ts'
import { assertSchemaVersion } from './core/database/assert_schema_version.ts'
import { createDatabases } from './core/database/create_databases.ts'
import type { Databases } from './core/database/create_databases.ts'
import { muteExpirationJob } from './features/moderation/mutes/mute_expiration_job.ts'
import { scheduledTasksJob } from './features/scheduled_tasks/scheduled_tasks_job.ts'
import { spamRetentionJob } from './features/spam/spam_retention_job.ts'
import { createErrorWindow } from './core/health/error_window.ts'
import { startHealthServer } from './core/health/health_server.ts'
import { createLogger } from './core/logger/logger.ts'
import { withErrorCounting } from './core/logger/with_error_counting.ts'
import { shutdownTelemetry } from './core/telemetry/shutdown_telemetry.ts'
import { DurableScheduler } from './core/scheduler/durable_scheduler.ts'

/** Résumé lisible d'une erreur de démarrage, sans pile d'appels. */
function describeStartupError(error: unknown): string {
	if (error instanceof AggregateError && error.message === '') {
		return error.errors.map((item: unknown) => describeStartupError(item)).join(' ; ')
	}
	if (error instanceof Error) {
		const code = 'code' in error && typeof error.code === 'string' ? error.code : null
		const text = error.message === '' ? error.name : error.message
		return code !== null && !text.includes(code) ? `${text} (${code})` : text
	}
	return String(error)
}

async function main(): Promise<void> {
	const bootLogger = createLogger({ level: 'info', pretty: false })
	let databases: Databases | null = null
	let healthServer: Server | null = null
	let client: ReturnType<typeof createClient> | null = null

	try {
		const env = loadEnv()
		const errors = createErrorWindow(env.HEALTH_ERROR_WINDOW_MINUTES * 60_000)
		const logger = withErrorCounting(
			createLogger({ level: env.LOG_LEVEL, pretty: env.LOG_PRETTY }),
			errors,
		)
		databases = createDatabases(env)
		await assertSchemaVersion(databases.userbot)
		const config = await ConfigStore.load({
			path: env.CONFIG_PATH,
			source: new StoredConfigRepository(databases.userbot),
			logger,
		})
		client = createClient()

		const handlers = buildHandlerIndex(registry)
		const context: AppContext = {
			client,
			env,
			config,
			db: databases,
			logger,
			runtime: new RuntimeState(),
			scheduler: new DurableScheduler({
				intervalMs: env.SCHEDULER_INTERVAL_MS,
				jobs: [
					auditRetentionJob,
					spamRetentionJob,
					muteExpirationJob,
					scheduledTasksJob,
					reminderJob,
					giveawayJob,
					joinBanExpirationJob,
				],
				logger,
			}),
			audit: new AuditRepository(databases.userbot),
			caches: createAppCaches(),
			handlers,
			version: packageJson.version,
		}

		for (const event of handlers.events) {
			event.register(client, context)
		}
		healthServer = startHealthServer(context, errors)
		const server = healthServer

		const stop = (signal: string, exitCode: number): Promise<void> =>
			shutdown({ context, healthServer: server, signal, exitCode })
		process.once('SIGINT', () => void stop('SIGINT', 0))
		process.once('SIGTERM', () => void stop('SIGTERM', 0))
		process.on('unhandledRejection', (error) => {
			logger.error({ error }, 'Promesse rejetée non gérée')
		})
		process.on('uncaughtException', (error) => {
			logger.fatal({ error }, 'Exception non interceptée')
			void stop('uncaughtException', 1)
		})

		await client.login(env.DISCORD_TOKEN)
	} catch (error) {
		bootLogger.fatal({}, `Démarrage impossible : ${describeStartupError(error)}`)
		process.exitCode = 1
		healthServer?.close()
		healthServer?.closeAllConnections()
		await client?.destroy()
		await databases?.destroyAll()
		await shutdownTelemetry()
	}
}

await main()
