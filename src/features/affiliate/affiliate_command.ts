import { ModalBuilder, SlashCommandBuilder, TextInputBuilder, TextInputStyle } from 'discord.js'
import { buildLabeledTextInput } from '../../shared/build_labeled_text_input.ts'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { AFFILIATE_MULTI_MODAL_ID } from './affiliate_multi_modal_id.ts'
import { runAffiliate } from './run_affiliate.ts'

export const affiliateCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('affiliate')
		.setDescription('Crée un lien affilié')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('simple')
				.setDescription('Crée un lien affilié')
				.addStringOption((option) =>
					option
						.setName('url')
						.setDescription('URL longue')
						.setMaxLength(2000)
						.setRequired(true),
				),
		)
		.addSubcommand((subcommand) =>
			subcommand.setName('multi').setDescription('Crée des liens affiliés'),
		),
	permission: null,
	execute: async (interaction, context) => {
		if (interaction.options.getSubcommand() === 'simple') {
			await runAffiliate(interaction, context, [
				interaction.options.getString('url', true).trim(),
			])
			return
		}
		await interaction.showModal(
			new ModalBuilder()
				.setCustomId(AFFILIATE_MULTI_MODAL_ID)
				.setTitle('Création de liens affiliés')
				.addLabelComponents(
					buildLabeledTextInput(
						'Collez ici les différents liens à affilier',
						new TextInputBuilder()
							.setCustomId('liens-affiliate-multi')
							.setStyle(TextInputStyle.Paragraph)
							.setMinLength(1)
							.setMaxLength(4000)
							.setRequired(true),
					),
				),
		)
	},
})
