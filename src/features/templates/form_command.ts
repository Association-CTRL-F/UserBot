import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import type { SlashCommandSubcommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { formAutocomplete } from './form_autocomplete.ts'
import { formCreate } from './form_create.ts'
import { formDelete } from './form_delete.ts'
import { formEdit } from './form_edit.ts'
import { formView } from './form_view.ts'

function withKey(
	subcommand: SlashCommandSubcommandBuilder,
	description: string,
	autocomplete: boolean,
): SlashCommandSubcommandBuilder {
	return subcommand.addStringOption((option) =>
		option
			.setName('cle')
			.setDescription(description)
			.setMaxLength(80)
			.setRequired(true)
			.setAutocomplete(autocomplete),
	)
}

export const formCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('form')
		.setDescription('Gère les modèles de messages et de formulaires')
		.addSubcommand((subcommand) =>
			withKey(
				subcommand.setName('edit').setDescription('Modifie un modèle'),
				'Modèle à modifier',
				true,
			),
		)
		.addSubcommand((subcommand) =>
			withKey(
				subcommand.setName('create').setDescription('Crée un nouveau modèle'),
				'Clé du nouveau modèle (minuscules, chiffres et _)',
				false,
			),
		)
		.addSubcommand((subcommand) =>
			withKey(
				subcommand
					.setName('delete')
					.setDescription('Supprime un modèle modifié (rétablit le modèle par défaut)'),
				'Modèle modifié à supprimer',
				true,
			),
		)
		.addSubcommand((subcommand) =>
			withKey(
				subcommand.setName('view').setDescription('Prévisualise un modèle'),
				'Modèle à prévisualiser',
				true,
			),
		),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'edit':
				return formEdit(interaction, context)
			case 'create':
				return formCreate(interaction, context)
			case 'delete':
				return formDelete(interaction, context)
			case 'view':
				return formView(interaction, context)
		}
	},
	autocomplete: formAutocomplete,
})
