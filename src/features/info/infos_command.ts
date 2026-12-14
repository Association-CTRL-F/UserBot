import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { infosBot } from './infos_bot.ts'
import { infosServer } from './infos_server.ts'

export const infosCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('infos')
		.setDescription('Donne quelques infos sur le serveur et le bot')
		.addSubcommand((subcommand) => subcommand.setName('bot').setDescription('Infos du bot'))
		.addSubcommand((subcommand) =>
			subcommand.setName('server').setDescription('Infos du serveur'),
		),
	permission: null,
	execute: async (interaction, context) => {
		if (interaction.options.getSubcommand() === 'bot') {
			await infosBot(interaction, context)
			return
		}
		await infosServer(interaction)
	},
})
