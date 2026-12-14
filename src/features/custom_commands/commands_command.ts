import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { commandsViewDetail } from './commands_view_detail.ts'
import { commandsViewList } from './commands_view_list.ts'

export const commandsCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('commands')
		.setDescription('Commandes personnalisées')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('view')
				.setDescription('Voir la liste des commandes')
				.addStringOption((option) =>
					option.setName('nom').setDescription('Nom de la commande'),
				),
		),
	permission: null,
	execute: async (interaction, context) => {
		const name = interaction.options.getString('nom')?.trim().toLowerCase() ?? ''
		return name === ''
			? commandsViewList(interaction, context)
			: commandsViewDetail(interaction, context, name)
	},
})
