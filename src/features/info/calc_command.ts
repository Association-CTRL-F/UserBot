import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { calculateSafely } from './calculate_safely.ts'
import { CalculatorError } from './calculator_error.ts'
import { escapeInlineCode } from './escape_inline_code.ts'

export const calcCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('calc')
		.setDescription('Calculatrice isolée avec limites de ressources')
		.addStringOption((option) =>
			option
				.setName('calcul')
				.setDescription('Calcul à effectuer')
				.setMaxLength(200)
				.setRequired(true),
		),
	permission: null,
	execute: async (interaction) => {
		const calculation = interaction.options.getString('calcul', true).trim()
		await runDeferredCommand(interaction, { ephemeral: false }, async () => {
			try {
				const result = await calculateSafely(calculation)
				await interaction.editReply({
					content: `Calcul : \`${escapeInlineCode(calculation)}\`\nRésultat : \`${escapeInlineCode(result)}\``,
				})
			} catch (error) {
				if (!(error instanceof CalculatorError)) {
					throw error
				}
				await interaction.editReply({
					content: `Calcul refusé ou invalide : ${error.message}`,
				})
			}
		})
	},
})
