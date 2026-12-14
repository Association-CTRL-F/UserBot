import { ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js'
import { buildLabeledTextInput } from '../../shared/build_labeled_text_input.ts'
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

/** Formulaire de création/modification d'une commande ; les identifiants des champs sont fixes. */
export function buildCustomCommandModal(options: Readonly<ModalOptions>): ModalBuilder {
	const { prefill } = options
	return new ModalBuilder()
		.setCustomId(options.customId)
		.setTitle(options.title)
		.addLabelComponents(
			buildLabeledTextInput(
				'Nom de la commande',
				withValue(
					new TextInputBuilder()
						.setCustomId('name')
						.setStyle(TextInputStyle.Short)
						.setMinLength(1)
						.setMaxLength(100)
						.setRequired(true),
					prefill?.name,
				),
			),
			buildLabeledTextInput(
				'Alias de la commande',
				withValue(
					new TextInputBuilder()
						.setCustomId('aliases')
						.setStyle(TextInputStyle.Paragraph)
						.setRequired(false),
					prefill?.aliases,
				),
			),
			buildLabeledTextInput(
				'Activation (1 = activée, 0 = désactivée)',
				new TextInputBuilder()
					.setCustomId('active')
					.setStyle(TextInputStyle.Short)
					.setValue(prefill?.active ?? '1')
					.setMinLength(1)
					.setMaxLength(1)
					.setRequired(true),
			),
			buildLabeledTextInput(
				'Contenu de la commande',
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
				'Infos du bouton de la commande',
				withValue(
					new TextInputBuilder()
						.setCustomId('button')
						.setPlaceholder('Texte|||https://exemple.com')
						.setStyle(TextInputStyle.Short)
						.setRequired(false),
					prefill?.button,
				),
			),
		)
}
