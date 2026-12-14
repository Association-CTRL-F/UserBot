import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { buildCustomCommandModal } from './build_custom_command_modal.ts'
import { commandsAdminDel } from './commands_admin_del.ts'
import { commandsAdminEdit } from './commands_admin_edit.ts'

export const commandsAdminCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('commands-admin')
		.setDescription('Gère les commandes personnalisées')
		.addSubcommand((subcommand) =>
			subcommand.setName('create').setDescription('Crée une nouvelle commande'),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('edit')
				.setDescription('Modifie une commande')
				.addStringOption((option) =>
					option
						.setName('nom')
						.setDescription('Nom de la commande à modifier')
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('del')
				.setDescription('Supprime une commande')
				.addStringOption((option) =>
					option
						.setName('nom')
						.setDescription('Nom de la commande à supprimer')
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'create':
				await interaction.showModal(
					buildCustomCommandModal({
						customId: 'command-create',
						title: "Création d'une nouvelle commande",
						prefill: null,
					}),
				)
				return
			case 'edit':
				return commandsAdminEdit(interaction, context)
			case 'del':
				return commandsAdminDel(interaction, context)
		}
	},
})
