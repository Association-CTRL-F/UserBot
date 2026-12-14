import { InvalidCustomCommandError } from './invalid_custom_command_error.ts'
import type { CustomCommandFields } from './custom_command_fields.ts'

export type CustomCommandFormInput = {
	readonly name: string
	readonly aliases: string
	readonly active: string
	readonly content: string
	readonly button: string
}

const TRIGGER_PATTERN = /^[a-zA-Z0-9]+$/
const BUTTON_LABEL_MAX_LENGTH = 80
const BUTTON_SEPARATOR = '|||'

function parseButton(raw: string): Pick<CustomCommandFields, 'buttonLabel' | 'buttonUrl'> {
	if (raw === '') {
		return { buttonLabel: null, buttonUrl: null }
	}
	const [label = '', url = '', ...rest] = raw.split(BUTTON_SEPARATOR).map((part) => part.trim())
	if (label === '' || url === '' || rest.length > 0) {
		throw new InvalidCustomCommandError('Le champ bouton doit être au format `Texte|||Lien` 😕')
	}
	if (label.length > BUTTON_LABEL_MAX_LENGTH) {
		throw new InvalidCustomCommandError(
			`Le texte du bouton est trop long (${BUTTON_LABEL_MAX_LENGTH} caractères maximum) 😕`,
		)
	}
	let parsedUrl: URL
	try {
		parsedUrl = new URL(url)
	} catch {
		throw new InvalidCustomCommandError("Le lien du bouton n'est pas valide 😕")
	}
	if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
		throw new InvalidCustomCommandError("Le lien du bouton n'est pas valide 😕")
	}
	return { buttonLabel: label, buttonUrl: url }
}

/**
 * Valide les champs du formulaire de création/modification d'une commande. Nom et alias sont
 * mis en minuscules ; les alias sont séparés par des virgules ou des espaces, dédoublonnés, et
 * un alias identique au nom est ignoré.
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
	const active = input.active.trim()
	if (active !== '0' && active !== '1') {
		throw new InvalidCustomCommandError('Le champ activation doit être défini sur 0 ou 1 😕')
	}
	const content = input.content.trim()
	if (content === '') {
		throw new InvalidCustomCommandError('Le contenu de la commande est vide 😕')
	}
	return {
		name,
		aliases,
		isActive: active === '1',
		content,
		...parseButton(input.button.trim()),
	}
}
