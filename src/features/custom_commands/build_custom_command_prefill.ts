import type { CustomCommand } from './custom_command.ts'
import { InvalidCustomCommandError } from './invalid_custom_command_error.ts'
import type { CustomCommandFormInput } from './parse_custom_command_form.ts'

/** Longueur maximale d'une valeur préremplie dans un champ de formulaire Discord. */
const MODAL_VALUE_MAX_LENGTH = 4000

/**
 * Valeurs de formulaire d'une commande existante. Un contenu trop long ne peut pas être
 * prérempli : la modification est refusée plutôt que de laisser Discord rejeter le formulaire.
 */
export function buildCustomCommandPrefill(
	command: Readonly<CustomCommand>,
): CustomCommandFormInput {
	if (command.content.length > MODAL_VALUE_MAX_LENGTH) {
		throw new InvalidCustomCommandError(
			`Le contenu de **${command.name}** dépasse ${MODAL_VALUE_MAX_LENGTH} caractères : Discord ne permet pas de le modifier dans un formulaire 😕`,
		)
	}
	const hasButton = command.buttonLabel !== null || command.buttonUrl !== null
	return {
		name: command.name,
		aliases: command.triggers.filter((trigger) => trigger !== command.name).join(', '),
		active: command.isActive ? '1' : '0',
		content: command.content,
		button: hasButton ? `${command.buttonLabel ?? ''}|||${command.buttonUrl ?? ''}` : '',
	}
}
