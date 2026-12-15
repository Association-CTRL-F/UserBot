import type { Server } from 'node:http'
import { shutdownTelemetry } from '../core/telemetry/shutdown_telemetry.ts'
import type { AppContext } from './app_context.ts'

type ShutdownOptions = {
	readonly context: AppContext
	readonly healthServer: Server | null
	readonly signal: string
	readonly exitCode: number
}

const SHUTDOWN_TIMEOUT_MS = 10_000

function closeServer(server: Server): Promise<void> {
	return new Promise((resolve) => {
		server.close(() => {
			resolve()
		})
		server.closeAllConnections()
	})
}

/** Arrêt propre : refuse les nouvelles interactions, arrête le scheduler, ferme serveur et bases. */
export async function shutdown(options: Readonly<ShutdownOptions>): Promise<void> {
	const { context, healthServer, signal, exitCode } = options
	if (context.runtime.shuttingDown) {
		return
	}
	context.runtime.shuttingDown = true
	context.runtime.ready = false
	context.logger.info({ signal }, 'Arrêt progressif démarré')

	const tasks = [context.scheduler.stop()]
	if (healthServer) {
		tasks.push(closeServer(healthServer))
	}
	const timeout = new Promise<void>((resolve) => {
		setTimeout(resolve, SHUTDOWN_TIMEOUT_MS).unref()
	})
	await Promise.race([Promise.allSettled(tasks), timeout])
	await Promise.race([context.db.destroyAll(), timeout])

	await context.client.destroy()
	context.logger.info({ signal }, 'Arrêt progressif terminé')
	await shutdownTelemetry()
	process.exitCode = exitCode
}
