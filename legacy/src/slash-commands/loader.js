import { readdir } from 'node:fs/promises'
import { removeFileExtension } from '../util/util.js'
import { applyDefaultPermissions } from '../core/permissions.js'
import { logger } from '../core/logger.js'

export const loadSlashCommands = async (client) => {
	const commandDirectories = (await readdir('./src/slash-commands', { withFileTypes: true }))
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
	const payload = []

	for (const category of commandDirectories) {
		const files = (await readdir(`./src/slash-commands/${category}`)).filter((file) =>
			file.endsWith('.js'),
		)
		client.commandsCategories.set(category, files.map(removeFileExtension))
		for (const file of files) {
			const command = applyDefaultPermissions(
				(await import(`../slash-commands/${category}/${file}`)).default,
			)
			if (command.data) {
				if (client.commands.has(command.data.name))
					throw new Error(`Commande dupliquée : ${command.data.name}`)
				client.commands.set(command.data.name, command)
				payload.push(command.data.toJSON())
			}
			if (command.contextMenu) {
				if (client.contextmenus.has(command.contextMenu.name))
					throw new Error(`Menu dupliqué : ${command.contextMenu.name}`)
				client.contextmenus.set(command.contextMenu.name, command)
				payload.push(command.contextMenu.toJSON())
			}
		}
	}
	logger.info({ count: payload.length }, 'Slash commands loaded')
	return payload
}

export default loadSlashCommands
