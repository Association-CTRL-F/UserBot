import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { bpCreate } from './bp_create.ts'
import { bpDel } from './bp_del.ts'
import { bpEnd } from './bp_end.ts'

export const bpCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('bp')
		.setDescription('Crée un bon-plan')
		.addSubcommand((subcommand) =>
			subcommand.setName('create').setDescription('Crée un nouveau bon-plan'),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('end')
				.setDescription('Clôture un bon-plan')
				.addStringOption((option) =>
					option
						.setName('id')
						.setDescription('ID du bon-plan à clôturer')
						.setMinLength(17)
						.setMaxLength(20)
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('del')
				.setDescription('Supprime un bon-plan')
				.addStringOption((option) =>
					option
						.setName('id')
						.setDescription('ID du bon-plan à supprimer')
						.setMinLength(17)
						.setMaxLength(20)
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'create':
				return bpCreate(interaction)
			case 'end':
				return bpEnd(interaction, context)
			case 'del':
				return bpDel(interaction, context)
		}
	},
})
