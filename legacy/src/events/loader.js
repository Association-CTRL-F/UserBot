import { readdir } from 'node:fs/promises'
import { removeFileExtension } from '../util/util.js'
import { logger } from '../core/logger.js'

export default async (client) => {
	const eventEntries = await readdir('./src/events', { withFileTypes: true })
	const eventCategories = eventEntries
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)

	for (const eventCategory of eventCategories) {
		const entries = await readdir(`./src/events/${eventCategory}`, { withFileTypes: true })
		const files = entries
			.filter(
				(entry) =>
					entry.isFile() &&
					entry.name.endsWith('.js') &&
					!entry.name.endsWith('Loader.js'),
			)
			.map((entry) => entry.name)

		for (const eventFile of files) {
			const eventModule = await import(`../events/${eventCategory}/${eventFile}`)
			const execute = eventModule.default
			const eventName = eventModule.eventName || removeFileExtension(eventFile)
			if (typeof execute !== 'function')
				throw new Error(`L'événement ${eventFile} n'exporte aucune fonction`)

			const listener = (...args) => {
				Promise.resolve(execute(...args, client)).catch((error) => {
					logger.error({ error, eventName, eventFile }, 'Discord event failed')
				})
			}
			if (eventModule.once) client.once(eventName, listener)
			else client.on(eventName, listener)
		}
	}
}
