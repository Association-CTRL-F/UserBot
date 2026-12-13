import { Collection, REST, Routes } from 'discord.js'
import { config as loadDotenv } from 'dotenv'
import { loadSlashCommands } from '../src/slash-commands/loader.js'

if (process.env.NODE_ENV !== 'production') loadDotenv({ path: './config/env/bot.env' })

const token = process.env.DISCORD_TOKEN
const applicationId = process.env.DISCORD_APPLICATION_ID
if (!token) throw new Error('DISCORD_TOKEN est obligatoire')
if (!applicationId) throw new Error('DISCORD_APPLICATION_ID est obligatoire')

const registry = {
	commands: new Collection(),
	contextmenus: new Collection(),
	commandsCategories: new Map(),
}
const commands = await loadSlashCommands(registry)
const rest = new REST({ version: '10' }).setToken(token)

if (process.env.DISCORD_DEV_GUILD_ID) {
	await rest.put(
		Routes.applicationGuildCommands(applicationId, process.env.DISCORD_DEV_GUILD_ID),
		{ body: commands },
	)
	console.log(`${commands.length} commandes déployées sur le serveur de développement`)
} else {
	await rest.put(Routes.applicationCommands(applicationId), { body: commands })
	console.log(`${commands.length} commandes globales déployées`)
}
