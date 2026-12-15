import { LabelBuilder } from 'discord.js'
import type { TextInputBuilder } from 'discord.js'

/**
 * Champ de formulaire : un champ texte avec son libellé (45 caractères au plus) et, si besoin,
 * une aide affichée dessous (100 caractères au plus).
 */
export function buildLabeledTextInput(
	label: string,
	input: TextInputBuilder,
	description?: string,
): LabelBuilder {
	const builder = new LabelBuilder().setLabel(label).setTextInputComponent(input)
	return description === undefined ? builder : builder.setDescription(description)
}
