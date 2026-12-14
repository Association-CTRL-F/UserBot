import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js'
import { readFileSync } from 'node:fs'
import { loadConfig } from '../core/config.js'
import { createDatabasePools, assertSchemaVersion } from '../core/database.js'
import { TtlMap, TtlSet } from '../core/cache.js'
import { logger } from '../core/logger.js'

const { version } = JSON.parse(readFileSync('./package.json', 'utf8'))

export default async () => {
	const fileConfig = await loadConfig()
	const pools = await createDatabasePools()
	await assertSchemaVersion(pools.userbot)

	const client = new Client({
		partials: [Partials.GuildMember, Partials.Message, Partials.Reaction, Partials.Channel],
		intents: [
			GatewayIntentBits.Guilds,
			GatewayIntentBits.GuildMembers,
			GatewayIntentBits.GuildBans,
			GatewayIntentBits.GuildMessages,
			GatewayIntentBits.GuildMessageReactions,
			GatewayIntentBits.GuildVoiceStates,
			GatewayIntentBits.MessageContent,
		],
	})

	client.commands = new Collection()
	client.contextmenus = new Collection()
	client.modals = new Collection()
	client.selectmenus = new Collection()
	client.buttons = new Collection()
	client.cooldowns = new Collection()
	client.workers = new Map()
	client.runtime = { ready: false, shuttingDown: false }
	client.logger = logger

	client.config = {
		timezone: fileConfig.timezone,
		db: { pools },
		bot: {
			token: process.env.DISCORD_TOKEN,
			richPresenceText: fileConfig.richPresenceText,
			version,
		},
		guild: fileConfig.guild,
	}

	client.cache = {
		deleteMessagesID: new TtlSet({ maxSize: 20_000 }),
		conseilsUsersID: new TtlSet({ maxSize: 5_000 }),
		blacklistedDomains: new TtlSet({ cleanupIntervalMs: 300_000, maxSize: 10_000 }),
		staffRolesReason: new TtlMap({ maxSize: 2_000 }),
		crossChannelSpam: new TtlMap({ cleanupIntervalMs: 60_000, maxSize: 10_000 }),
		attachmentHashes: new TtlMap({ cleanupIntervalMs: 300_000, maxSize: 2_000 }),
	}

	client.commandsCategories = new Map()
	client.modalsCategories = new Map()
	client.selectMenusCategories = new Map()
	client.buttonsCategories = new Map()
	client.voiceManager = new Map()

	return client
}
