import { closeDatabasePools } from './database.js'
import { logger } from './logger.js'

let shuttingDown = false

export const shutdown = async ({ client, healthServer, signal = 'unknown', exitCode = 0 }) => {
	if (shuttingDown) return
	shuttingDown = true
	client.runtime = { ...(client.runtime || {}), shuttingDown: true, ready: false }
	logger.info({ signal }, 'Graceful shutdown started')

	const tasks = []
	for (const worker of client.workers?.values?.() || []) {
		if (typeof worker.stop === 'function') tasks.push(Promise.resolve(worker.stop()))
	}
	for (const cache of Object.values(client.cache || {})) {
		if (typeof cache?.stop === 'function') cache.stop()
	}
	if (healthServer) {
		tasks.push(new Promise((resolve) => healthServer.close(resolve)))
	}
	tasks.push(closeDatabasePools(client.config?.db?.pools))

	await Promise.race([
		Promise.allSettled(tasks),
		new Promise((resolve) => setTimeout(resolve, 10_000)),
	])
	client.destroy()
	logger.info({ signal }, 'Graceful shutdown completed')
	process.exitCode = exitCode
}
