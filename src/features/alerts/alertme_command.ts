import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { alertmeCreate } from './alertme_create.ts'
import { alertmeDel } from './alertme_del.ts'
import { alertmeView } from './alertme_view.ts'

export const alertmeCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('alertme')
		.setDescription('Gère les alertes')
		.addSubcommand((subcommand) =>
			subcommand.setName('view').setDescription('Voir la liste de ses alertes'),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('create')
				.setDescription('Crée une alerte')
				.addStringOption((option) =>
					option
						.setName('texte')
						.setDescription('Texte sur lequel vous voulez être alerté')
						.setMaxLength(255)
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('del')
				.setDescription('Supprime une alerte')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription("ID de l'alerte")
						.setMinValue(1)
						.setRequired(true),
				),
		),
	permission: null,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'view':
				return alertmeView(interaction, context)
			case 'create':
				return alertmeCreate(interaction, context)
			case 'del':
				return alertmeDel(interaction, context)
		}
	},
})
