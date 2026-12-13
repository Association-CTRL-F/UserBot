import { EmbedBuilder, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { runDiagnostics } from './run_diagnostics.ts'
import type { DiagnosticLine } from './run_diagnostics.ts'

const ICONS = { ok: '✅', error: '❌', skipped: '⚪' } as const

function formatLine(line: Readonly<DiagnosticLine>): string {
	const base = `${ICONS[line.status]} ${line.label}`
	return line.detail === undefined ? base : `${base} : ${line.detail}`
}

export const doctorCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('doctor')
		.setDescription('Vérifie la configuration et la santé du bot'),
	permission: PermissionFlagsBits.Administrator,
	execute: async (interaction, context) => {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const lines = await runDiagnostics(context, interaction.guild)
		const embed = new EmbedBuilder()
			.setTitle('Diagnostic UserBot')
			.setColor(lines.some((line) => line.status === 'error') ? '#BB2528' : '#57C92A')
			.setDescription(lines.map(formatLine).join('\n').slice(0, 4096))
			.setFooter({ text: `Version ${context.version}` })
			.setTimestamp()
		await interaction.editReply({ embeds: [embed] })
	},
})
