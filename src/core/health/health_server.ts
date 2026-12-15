import { createServer } from 'node:http'
import type { Server, ServerResponse } from 'node:http'
import { sql } from 'kysely'
import type { AppContext } from '../../app/app_context.ts'
import { describeErrorHealth } from './describe_error_health.ts'
import type { ErrorWindow } from './error_window.ts'

function sendJson(
	response: ServerResponse,
	status: number,
	body: Readonly<Record<string, unknown>>,
): void {
	response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
	response.end(JSON.stringify(body))
}

async function isDatabaseReachable(context: AppContext): Promise<boolean> {
	try {
		await sql`select 1`.execute(context.db.userbot)
		return true
	} catch {
		return false
	}
}

async function answerReady(context: AppContext, response: ServerResponse): Promise<void> {
	const discord = context.client.isReady() && context.runtime.ready
	const database = await isDatabaseReachable(context)
	const scheduler = context.scheduler.isRunning
	const ready = discord && database && scheduler && !context.runtime.shuttingDown
	sendJson(response, ready ? 200 : 503, {
		status: ready ? 'ready' : 'not_ready',
		discord,
		database,
		scheduler,
	})
}

function answerErrors(context: AppContext, errors: ErrorWindow, response: ServerResponse): void {
	const health = describeErrorHealth(
		errors.count(),
		context.env.HEALTH_ERROR_THRESHOLD,
		context.env.HEALTH_ERROR_WINDOW_MINUTES,
	)
	sendJson(response, health.httpStatus, health.body)
}

/**
 * `/health/live` et `/health/ready` servent au healthcheck Docker ; `/health/errors` à une sonde
 * externe qui alerte quand le bot logue trop d'erreurs.
 */
export function startHealthServer(context: AppContext, errors: ErrorWindow): Server {
	const server = createServer((request, response) => {
		if (request.url === '/health/live') {
			sendJson(response, 200, { status: 'alive' })
		} else if (request.url === '/health/errors') {
			answerErrors(context, errors, response)
		} else if (request.url === '/health/ready') {
			answerReady(context, response).catch((error: unknown) => {
				context.logger.error({ error }, 'Échec de la sonde de disponibilité')
				sendJson(response, 503, { status: 'not_ready' })
			})
		} else {
			sendJson(response, 404, { status: 'not_found' })
		}
	})
	server.on('error', (error) => {
		context.logger.error({ error }, 'Erreur du serveur de santé')
	})
	server.listen(context.env.HEALTH_PORT, '0.0.0.0', () => {
		context.logger.info({ port: context.env.HEALTH_PORT }, 'Serveur de santé en écoute')
	})
	return server
}
