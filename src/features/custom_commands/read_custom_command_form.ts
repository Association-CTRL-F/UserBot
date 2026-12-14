import type { ModalSubmitFields } from 'discord.js'
import type { CustomCommandFormInput } from './parse_custom_command_form.ts'

/** Lit les champs saisis dans le formulaire construit par `buildCustomCommandModal`. */
export function readCustomCommandForm(fields: ModalSubmitFields): CustomCommandFormInput {
	return {
		name: fields.getTextInputValue('name'),
		aliases: fields.getTextInputValue('aliases'),
		active: fields.getTextInputValue('active'),
		content: fields.getTextInputValue('content'),
		button: fields.getTextInputValue('button'),
	}
}
