import { SlashCommandBuilder } from 'discord.js'
import { calculateSafely } from '../../services/calculatorService.js'

export default {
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

	interaction: async (interaction) => {
		const calculation = interaction.options.getString('calcul', true).trim()
		await interaction.deferReply()
		try {
			const result = await calculateSafely(calculation)
			return interaction.editReply({
				content: `Calcul : \`${calculation}\`\nRésultat : \`${result}\``,
			})
		} catch (error) {
			return interaction.editReply({
				content: `Calcul refusé ou invalide : ${error.message}`,
			})
		}
	},
}
