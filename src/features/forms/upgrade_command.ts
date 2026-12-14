import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { upgradeFormSpec } from './upgrade_form_spec.ts'
import { runFormRequest } from './run_form_request.ts'

export const upgradeCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName(upgradeFormSpec.name)
		.setDescription(upgradeFormSpec.commandDescription)
		.addUserOption((option) => option.setName('membre').setDescription('Membre')),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		await runFormRequest({
			interaction,
			context,
			spec: upgradeFormSpec,
			targetUser: interaction.options.getUser('membre') ?? interaction.user,
		})
	},
})
