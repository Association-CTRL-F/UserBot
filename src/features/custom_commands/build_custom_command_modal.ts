import { ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js'
import { buildLabeledTextInput } from '../../shared/build_labeled_text_input.ts'
import { BUTTON_LIMITS } from './custom_command_button_limits.ts'
import type { CustomCommandFormInput } from './parse_custom_command_form.ts'

type ModalOptions = {
	readonly customId: string
	readonly title: string
	/** Valeurs préremplies (modification) ; `null` pour une création. */
	readonly prefill: Readonly<CustomCommandFormInput> | null
}

function withValue(input: TextInputBuilder, value: string | undefined): TextInputBuilder {
	return value === undefined || value === '' ? input : input.setValue(value)
}

/**
 * Formulaire de création/modification d'une commande (5 champs, le maximum d'un formulaire
 * Discord) ; les identifiants des champs sont fixes, lus par `readCustomCommandForm`.
 */
export function buildCustomCommandModal(options: Readonly<ModalOptions>): ModalBuilder {
	const { prefill } = options
	return new ModalBuilder()
		.setCustomId(options.customId)
		.setTitle(options.title)
		.addLabelComponents(
			buildLabeledTextInput(
				'Nom',
				withValue(
					new TextInputBuilder()
						.setCustomId('name')
						.setStyle(TextInputStyle.Short)
						.setMinLength(1)
						.setMaxLength(100)
						.setRequired(true),
					prefill?.name,
				),
				'Lettres et chiffres uniquement, sans le préfixe',
			),
			buildLabeledTextInput(
				'Alias',
				withValue(
					new TextInputBuilder()
						.setCustomId('aliases')
						.setStyle(TextInputStyle.Short)
						.setRequired(false),
					prefill?.aliases,
				),
				'Autres noms, séparés par des virgules ou des espaces',
			),
			buildLabeledTextInput(
				'Contenu',
				withValue(
					new TextInputBuilder()
						.setCustomId('content')
						.setStyle(TextInputStyle.Paragraph)
						.setMinLength(1)
						.setMaxLength(4000)
						.setRequired(true),
					prefill?.content,
				),
			),
			buildLabeledTextInput(
				'Texte du bouton',
				withValue(
					new TextInputBuilder()
						.setCustomId('button_label')
						.setStyle(TextInputStyle.Short)
						.setMaxLength(BUTTON_LIMITS.labelMaxLength)
						.setPlaceholder('Site officiel')
						.setRequired(false),
					prefill?.buttonLabel,
				),
				'Facultatif : laissez texte et lien vides pour ne pas mettre de bouton',
			),
			buildLabeledTextInput(
				'Lien du bouton',
				withValue(
					new TextInputBuilder()
						.setCustomId('button_url')
						.setStyle(TextInputStyle.Short)
						.setMaxLength(BUTTON_LIMITS.urlMaxLength)
						.setPlaceholder('https://exemple.com')
						.setRequired(false),
					prefill?.buttonUrl,
				),
			),
		)
}
