import { BUTTON_LIMITS } from './custom_command_button_limits.ts'
import type { CustomCommandFields } from './custom_command_fields.ts'
import { InvalidCustomCommandError } from './invalid_custom_command_error.ts'

export type CustomCommandFormInput = {
	readonly name: string
	readonly aliases: string
	readonly content: string
	readonly buttonLabel: string
	readonly buttonUrl: string
}

const TRIGGER_PATTERN = /^[a-zA-Z0-9]+$/

function parseButton(
	rawLabel: string,
	rawUrl: string,
): Pick<CustomCommandFields, 'buttonLabel' | 'buttonUrl'> {
	const label = rawLabel.trim()
	const url = rawUrl.trim()
	if (label === '' && url === '') {
		return { buttonLabel: null, buttonUrl: null }
	}
	if (url === '') {
		throw new InvalidCustomCommandError('Le bouton a un texte mais pas de lien 😕')
	}
	if (label === '') {
		throw new InvalidCustomCommandError('Le bouton a un lien mais pas de texte 😕')
	}
	if (label.length > BUTTON_LIMITS.labelMaxLength) {
		throw new InvalidCustomCommandError(
			`Le texte du bouton est trop long (${BUTTON_LIMITS.labelMaxLength} caractères maximum) 😕`,
		)
	}
	if (url.length > BUTTON_LIMITS.urlMaxLength) {
		throw new InvalidCustomCommandError(
			`Le lien du bouton est trop long (${BUTTON_LIMITS.urlMaxLength} caractères maximum) 😕`,
		)
	}
	let parsedUrl: URL
	try {
		parsedUrl = new URL(url)
	} catch {
		throw new InvalidCustomCommandError("Le lien du bouton n'est pas valide 😕")
	}
	if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
		throw new InvalidCustomCommandError(
			'Le lien du bouton doit commencer par `http://` ou `https://` 😕',
		)
	}
	return { buttonLabel: label, buttonUrl: url }
}

/**
 * Valide les champs du formulaire de création/modification d'une commande. Nom et alias sont
 * mis en minuscules ; les alias sont séparés par des virgules ou des espaces, dédoublonnés, et
 * un alias identique au nom est ignoré. Le bouton est facultatif, mais texte et lien vont ensemble.
 */
export function parseCustomCommandForm(
	input: Readonly<CustomCommandFormInput>,
): CustomCommandFields {
	const name = input.name.trim().toLowerCase()
	if (!TRIGGER_PATTERN.test(name)) {
		throw new InvalidCustomCommandError(
			"Le nom de commande n'est pas valide (alphanumérique uniquement) 😕",
		)
	}
	const aliases = [
		...new Set(
			input.aliases
				.toLowerCase()
				.split(/[,\s]+/)
				.filter((alias) => alias !== '' && alias !== name),
		),
	]
	if (aliases.some((alias) => !TRIGGER_PATTERN.test(alias))) {
		throw new InvalidCustomCommandError(
			'Un ou plusieurs alias ne sont pas valides (alphanumériques uniquement) 😕',
		)
	}
	const content = input.content.trim()
	if (content === '') {
		throw new InvalidCustomCommandError('Le contenu de la commande est vide 😕')
	}
	return { name, aliases, content, ...parseButton(input.buttonLabel, input.buttonUrl) }
}
