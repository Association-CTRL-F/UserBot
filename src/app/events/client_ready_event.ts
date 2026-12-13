import { ActivityType } from 'discord.js'
import { defineEvent } from './define_event.ts'

export const clientReadyEvent = defineEvent({
	event: 'clientReady',
	once: true,
	execute: async (context, client) => {
		try {
			const guild = await client.guilds.fetch(context.config.current.guild.GUILD_ID)
			context.scheduler.start(context)

			const text = context.config.current.richPresenceText
			client.user.setPresence({
				activities: text === '' ? [] : [{ name: text, type: ActivityType.Playing }],
				status: 'online',
			})
			context.runtime.ready = true
			context.logger.info({ user: client.user.tag, guildId: guild.id }, 'Client Discord prêt')
		} catch (error) {
			context.logger.error(
				{ error },
				'Initialisation après connexion impossible : le bot ne sera pas déclaré prêt',
			)
		}
	},
})
