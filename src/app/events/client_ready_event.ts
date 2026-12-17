import { syncApplicationCommands } from '../commands/sync_application_commands.ts'
import { defineEvent } from './define_event.ts'

export const clientReadyEvent = defineEvent({
	event: 'clientReady',
	once: true,
	execute: async (context, client) => {
		try {
			const guild = await client.guilds.fetch(context.config.current.guild.GUILD_ID)
			context.scheduler.start(context)
			// La présence est appliquée par `shardReadyEvent`, à chaque identification.
			context.runtime.ready = true
			context.logger.info({ user: client.user.tag, guildId: guild.id }, 'Client Discord prêt')
		} catch (error) {
			context.logger.error(
				{ error },
				'Initialisation après connexion impossible : le bot ne sera pas déclaré prêt',
			)
		}

		// Un échec ici ne doit pas empêcher le bot de servir : les commandes déjà publiées restent.
		try {
			await syncApplicationCommands(client, context)
		} catch (error) {
			context.logger.error({ error }, 'Publication des commandes slash impossible')
		}
	},
})
