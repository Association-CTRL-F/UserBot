import { LabelBuilder } from 'discord.js'
import type { TextInputBuilder } from 'discord.js'

/** Champ de formulaire : un champ texte avec son libellé (45 caractères au plus). */
export function buildLabeledTextInput(label: string, input: TextInputBuilder): LabelBuilder {
	return new LabelBuilder().setLabel(label).setTextInputComponent(input)
}
