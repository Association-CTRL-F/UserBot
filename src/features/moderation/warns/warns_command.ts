import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../../app/interactions/slash_command.ts'
import { warnsClear } from './warns_clear.ts'
import { warnsCreate } from './warns_create.ts'
import { warnsDel } from './warns_del.ts'
import { warnsEdit } from './warns_edit.ts'
import { warnsView } from './warns_view.ts'

export const warnsCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('warns')
		.setDescription('Gère les avertissements')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('view')
				.setDescription("Voir les avertissements d'un membre")
				.addUserOption((option) =>
					option
						.setName('membre')
						.setDescription('Membre ou Discord ID')
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('create')
				.setDescription('Crée un nouvel avertissement')
				.addUserOption((option) =>
					option
						.setName('membre')
						.setDescription('Membre ou Discord ID')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('raison')
						.setDescription("Raison de l'avertissement")
						.setMaxLength(900)
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('notify')
						.setDescription('Avertir le membre par message privé')
						.setRequired(true),
				)
				.addAttachmentOption((option) =>
					option.setName('preuve').setDescription("Preuve de l'avertissement"),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('edit')
				.setDescription('Modifie un avertissement')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription("ID de l'avertissement")
						.setMinValue(1)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('raison')
						.setDescription("Raison de l'avertissement")
						.setMaxLength(900)
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('del')
				.setDescription('Supprime un avertissement')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription("ID de l'avertissement")
						.setMinValue(1)
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('clear')
				.setDescription("Supprime tous les avertissements d'un membre")
				.addUserOption((option) =>
					option
						.setName('membre')
						.setDescription('Membre ou Discord ID')
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.ModerateMembers,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'view':
				return warnsView(interaction, context)
			case 'create':
				return warnsCreate(interaction, context)
			case 'edit':
				return warnsEdit(interaction, context)
			case 'del':
				return warnsDel(interaction, context)
			case 'clear':
				return warnsClear(interaction, context)
		}
	},
})
