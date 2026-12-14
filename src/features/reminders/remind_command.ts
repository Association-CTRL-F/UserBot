import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { remindCreate } from './remind_create.ts'
import { remindDel } from './remind_del.ts'
import { remindEdit } from './remind_edit.ts'
import { remindView } from './remind_view.ts'

export const remindCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('remind')
		.setDescription('Gère les rappels durables, y compris après un redémarrage')
		.addSubcommand((sub) => sub.setName('view').setDescription('Affiche tes rappels actifs'))
		.addSubcommand((sub) =>
			sub
				.setName('create')
				.setDescription('Crée un rappel')
				.addStringOption((option) =>
					option
						.setName('temps')
						.setDescription('Délai : 10m, 2h, 1h30m, 30d, 1y…')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('rappel')
						.setDescription('Texte du rappel')
						.setMaxLength(1500)
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('private')
						.setDescription('Envoyer en message privé')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('repetition')
						.setDescription(
							'Répétition facultative : 1d, 1w, 1mois non accepté ; utilise 30d',
						),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('edit')
				.setDescription('Modifie un rappel')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription('ID du rappel')
						.setMinValue(1)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option.setName('temps').setDescription('Nouveau délai').setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('rappel')
						.setDescription('Nouveau texte')
						.setMaxLength(1500)
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('private')
						.setDescription('Envoyer en message privé')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('repetition')
						.setDescription(
							'Répétition facultative ; "off" pour désactiver, vide pour la conserver',
						),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('del')
				.setDescription('Supprime un rappel')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription('ID du rappel')
						.setMinValue(1)
						.setRequired(true),
				),
		),
	permission: null,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'view':
				return remindView(interaction, context)
			case 'create':
				return remindCreate(interaction, context)
			case 'edit':
				return remindEdit(interaction, context)
			case 'del':
				return remindDel(interaction, context)
		}
	},
})
