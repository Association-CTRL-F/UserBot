import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { configFormSpec } from './config_form_spec.ts'
import { runFormRequest } from './run_form_request.ts'

export const configCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName(configFormSpec.name)
		.setDescription(configFormSpec.commandDescription)
		.addUserOption((option) => option.setName('membre').setDescription('Membre')),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		await runFormRequest({
			interaction,
			context,
			spec: configFormSpec,
			targetUser: interaction.options.getUser('membre') ?? interaction.user,
		})
	},
})
