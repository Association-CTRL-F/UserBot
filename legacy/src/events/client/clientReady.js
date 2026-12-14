import { ActivityType } from 'discord.js'
import voiceChannels from './voiceChannelsLoader.js'
import noSpeak from './noSpeakLoader.js'
import { DurableScheduler } from '../../workers/durableScheduler.js'
import { logger } from '../../core/logger.js'

export const once = true

export default async (client) => {
	const guild = await client.guilds.fetch(client.config.guild.GUILD_ID)
	await voiceChannels(client, client.config.db.pools.userbot, guild)
	await Promise.resolve(noSpeak(client, guild))

	const scheduler = new DurableScheduler(client, {
		intervalMs: Number(process.env.SCHEDULER_INTERVAL_MS || 10_000),
	})
	client.workers.set('durableScheduler', scheduler)
	scheduler.start()

	const text = client.config.bot.richPresenceText
	client.user.setPresence({
		activities: text ? [{ name: text, type: ActivityType.Playing }] : [],
		status: 'online',
	})
	client.runtime.ready = true
	logger.info({ user: client.user.tag, guildId: guild.id }, 'Discord client ready')
}
