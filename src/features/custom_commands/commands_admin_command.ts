import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import type { SlashCommandSubcommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { buildCustomCommandModal } from './build_custom_command_modal.ts'
import { commandsAdminAutocomplete } from './commands_admin_autocomplete.ts'
import { commandsAdminDel } from './commands_admin_del.ts'
import { commandsAdminEdit } from './commands_admin_edit.ts'
import { commandsAdminSetActive } from './commands_admin_set_active.ts'

/** Sous-commande visant une commande existante, choisie par autocomplétion. */
function targetingCommand(
	subcommand: SlashCommandSubcommandBuilder,
	name: string,
	description: string,
): SlashCommandSubcommandBuilder {
	return subcommand
		.setName(name)
		.setDescription(description)
		.addStringOption((option) =>
			option
				.setName('nom')
				.setDescription('Nom de la commande')
				.setMaxLength(100)
				.setRequired(true)
				.setAutocomplete(true),
		)
}

export const commandsAdminCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('commands-admin')
		.setDescription('Gère les commandes personnalisées')
		.addSubcommand((subcommand) =>
			subcommand.setName('create').setDescription('Crée une nouvelle commande'),
		)
		.addSubcommand((subcommand) => targetingCommand(subcommand, 'edit', 'Modifie une commande'))
		.addSubcommand((subcommand) =>
			targetingCommand(subcommand, 'enable', 'Active une commande désactivée'),
		)
		.addSubcommand((subcommand) =>
			targetingCommand(subcommand, 'disable', 'Désactive une commande sans la supprimer'),
		)
		.addSubcommand((subcommand) =>
			targetingCommand(subcommand, 'del', 'Supprime une commande'),
		),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'create':
				await interaction.showModal(
					buildCustomCommandModal({
						customId: 'command-create',
						title: 'Nouvelle commande',
						prefill: null,
					}),
				)
				return
			case 'edit':
				return commandsAdminEdit(interaction, context)
			case 'enable':
				return commandsAdminSetActive(interaction, context, true)
			case 'disable':
				return commandsAdminSetActive(interaction, context, false)
			case 'del':
				return commandsAdminDel(interaction, context)
		}
	},
	autocomplete: commandsAdminAutocomplete,
})
