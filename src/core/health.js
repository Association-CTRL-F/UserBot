import { createServer } from 'node:http'
import { logger } from './logger.js'

const json = (response, status, body) => {
	response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
	response.end(JSON.stringify(body))
}

export const startHealthServer = (client) => {
	const port = Number(process.env.HEALTH_PORT || 3000)
	const server = createServer(async (request, response) => {
		if (request.url === '/health/live') return json(response, 200, { status: 'alive' })
		if (request.url !== '/health/ready') return json(response, 404, { status: 'not_found' })

		let database = false
		try {
			await client.config.db.pools.userbot.query('SELECT 1')
			database = true
		} catch {}

		const discord = Boolean(client.isReady())
		const workers = [...(client.workers?.values?.() || [])].every(
			(worker) => worker.isRunning !== false,
		)
		const ready = discord && database && workers && !client.runtime?.shuttingDown
		return json(response, ready ? 200 : 503, {
			status: ready ? 'ready' : 'not_ready',
			discord,
			database,
			workers,
		})
	})
	server.listen(port, '0.0.0.0', () => logger.info({ port }, 'Health server listening'))
	return server
}
