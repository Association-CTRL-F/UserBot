import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { buildDiagnosticEmbeds } from './build_diagnostic_embeds.ts'
import { runDiagnostics } from './run_diagnostics.ts'

export const doctorCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('doctor')
		.setDescription('Vérifie la configuration et la santé du bot'),
	permission: PermissionFlagsBits.Administrator,
	execute: async (interaction, context) => {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const lines = await runDiagnostics(context, interaction.guild)
		await interaction.editReply({ embeds: [...buildDiagnosticEmbeds(lines, context.version)] })
	},
})
