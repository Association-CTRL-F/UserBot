import prepareClient from './util/clientLoader.js'
import eventsLoader from './events/loader.js'
import modalsLoader from './modals/loader.js'
import menusLoader from './select-menus/loader.js'
import buttonsLoader from './buttons/loader.js'
import { loadSlashCommands } from './slash-commands/loader.js'
import { shutdown } from './core/shutdown.js'
import { startHealthServer } from './core/health.js'
import { logger } from './core/logger.js'

const run = async () => {
	if (process.env.NODE_ENV !== 'production') {
		const dotenv = await import('dotenv')
		dotenv.config({ path: './config/env/bot.env', quiet: true })
	}

	const client = await prepareClient()
	await Promise.all([
		eventsLoader(client),
		modalsLoader(client),
		menusLoader(client),
		buttonsLoader(client),
	])
	await loadSlashCommands(client)
	const healthServer = startHealthServer(client)

	const stop = (signal, exitCode = 0) => shutdown({ client, healthServer, signal, exitCode })
	process.once('SIGINT', () => void stop('SIGINT'))
	process.once('SIGTERM', () => void stop('SIGTERM'))
	process.on('unhandledRejection', (error) => logger.error({ error }, 'Unhandled rejection'))
	process.on('uncaughtException', (error) => {
		logger.fatal({ error }, 'Uncaught exception')
		void stop('uncaughtException', 1)
	})

	await client.login(client.config.bot.token)
}

run().catch((error) => {
	logger.fatal({ error }, 'Startup failed')
	process.exitCode = 1
})
