import { ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js'
import { buildLabeledTextInput } from '../../shared/build_labeled_text_input.ts'
import { InvalidTemplateError } from './invalid_template_error.ts'

/** Longueur maximale d'un champ de formulaire Discord (et donc d'un contenu prérempli). */
const MODAL_VALUE_MAX_LENGTH = 4000

type ModalOptions = {
	readonly customId: string
	readonly title: string
	/** Contenu actuel du modèle ; `null` pour une création. */
	readonly prefill: string | null
}

/** Formulaire d'édition du contenu d'un modèle ; refuse un contenu trop long pour être prérempli. */
export function buildTemplateModal(options: Readonly<ModalOptions>): ModalBuilder {
	if (options.prefill !== null && options.prefill.length > MODAL_VALUE_MAX_LENGTH) {
		throw new InvalidTemplateError(
			`Ce modèle dépasse ${MODAL_VALUE_MAX_LENGTH} caractères : Discord ne permet pas de le modifier dans un formulaire 😕`,
		)
	}
	const input = new TextInputBuilder()
		.setCustomId('content')
		.setStyle(TextInputStyle.Paragraph)
		.setMinLength(1)
		.setMaxLength(MODAL_VALUE_MAX_LENGTH)
		.setRequired(true)
	return new ModalBuilder()
		.setCustomId(options.customId)
		.setTitle(options.title)
		.addLabelComponents(
			buildLabeledTextInput(
				'Contenu du modèle',
				options.prefill === null ? input : input.setValue(options.prefill),
			),
		)
}
