import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { voteCreate } from './vote_create.ts'
import { voteEdit } from './vote_edit.ts'

export const voteCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('vote')
		.setDescription('Gère les votes')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('create')
				.setDescription('Crée un embed avec la proposition et des émojis pour voter')
				.addStringOption((option) =>
					option
						.setName('proposition')
						.setDescription('Proposition de vote')
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('anonyme')
						.setDescription('Veux-tu que le vote soit anonyme ?')
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('thread')
						.setDescription('Veux-tu créer un thread associé ?')
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('edit')
				.setDescription('Modifie un message de vote avec la nouvelle proposition')
				.addStringOption((option) =>
					option
						.setName('id')
						.setDescription('ID de la proposition à éditer')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('proposition')
						.setDescription('Nouvelle proposition de vote')
						.setRequired(true),
				),
		),
	permission: null,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'create':
				return voteCreate(interaction, context)
			case 'edit':
				return voteEdit(interaction, context)
		}
	},
})
