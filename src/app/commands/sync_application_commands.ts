import { Routes } from 'discord.js'
import type { Client } from 'discord.js'
import type { AppContext } from '../app_context.ts'
import { needsCommandSync } from './needs_command_sync.ts'

/**
 * Publie les commandes slash au démarrage, comme le faisait l'ancien bot, mais seulement si
 * elles diffèrent de celles enregistrées chez Discord. Globales en production, propres au
 * serveur de développement si `DISCORD_DEV_GUILD_ID` est défini. L'écrasement est complet :
 * une commande retirée du bot disparaît de Discord.
 */
export async function syncApplicationCommands(
	client: Client<true>,
	context: AppContext,
): Promise<void> {
	const devGuildId = context.env.DISCORD_DEV_GUILD_ID
	const route =
		devGuildId === undefined
			? Routes.applicationCommands(client.application.id)
			: Routes.applicationGuildCommands(client.application.id, devGuildId)
	const scope = devGuildId === undefined ? 'global' : 'guild'
	const local = context.handlers.allCommands().map((command) => command.data.toJSON())

	const registered: unknown = await client.rest.get(route)
	if (Array.isArray(registered) && !needsCommandSync(registered, local, scope)) {
		context.logger.info({ count: local.length, scope }, 'Commandes slash déjà à jour')
		return
	}

	await client.rest.put(route, { body: local })
	context.logger.info({ count: local.length, scope }, 'Commandes slash publiées')
}
