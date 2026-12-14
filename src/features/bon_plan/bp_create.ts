import { ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js'
import type { LabelBuilder } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import { buildLabeledTextInput } from '../../shared/build_labeled_text_input.ts'
import { BP_MODAL_ID } from './bp_modal_id.ts'

function buildTextRow(customId: string, label: string, maxLength: number): LabelBuilder {
	return buildLabeledTextInput(
		label,
		new TextInputBuilder()
			.setCustomId(customId)
			.setStyle(TextInputStyle.Short)
			.setMinLength(1)
			.setMaxLength(maxLength)
			.setRequired(true),
	)
}

/** `/bp create` : affiche le formulaire de création, traité par `bpModal`. */
export async function bpCreate(interaction: ChatInputCommandInteraction<'cached'>): Promise<void> {
	await interaction.showModal(
		new ModalBuilder()
			.setCustomId(BP_MODAL_ID)
			.setTitle('Création de bon-plan')
			.addLabelComponents(
				buildTextRow('bp-titre', 'Donnez un titre à votre bon-plan', 256),
				buildTextRow('bp-description', 'Donnez une description courte du bon-plan', 4000),
				buildTextRow('bp-lien', 'Donnez le lien du bon-plan', 1000),
			),
	)
}
