import { TEMPLATE_KEYS } from './template_keys.ts'

export type TemplateChoice = {
	readonly name: string
	readonly value: string
}

type ChoiceSource = {
	readonly key: string
	readonly isGlobalDefault: boolean
}

const MAX_CHOICES = 25
const MAX_NAME_LENGTH = 100

const KNOWN_ROLES = new Map<string, string>(Object.entries(TEMPLATE_KEYS))

function describe(template: Readonly<ChoiceSource>): string {
	const role = KNOWN_ROLES.get(template.key) ?? 'Modèle personnalisé'
	return `${template.key} — ${role}${template.isGlobalDefault ? '' : ' (modifié)'}`
}

/** Propositions d'autocomplétion (25 au plus) dont la clé contient la saisie. */
export function buildTemplateChoices(
	templates: readonly ChoiceSource[],
	query: string,
): TemplateChoice[] {
	const needle = query.trim().toLowerCase()
	return templates
		.filter((template) => template.key.toLowerCase().includes(needle))
		.slice(0, MAX_CHOICES)
		.map((template) => ({
			name: describe(template).slice(0, MAX_NAME_LENGTH),
			value: template.key,
		}))
}
