import { InvalidTemplateError } from './invalid_template_error.ts'
import { TEMPLATE_KEYS } from './template_keys.ts'

const KEY_PATTERN = /^[a-z0-9_]+$/
/** Garde la clé dans la limite d'un customId (`template-edit:<clé>`, 100 caractères). */
const KEY_MAX_LENGTH = 80

/** Accepte une clé en minuscules/chiffres/`_`, ou l'une des clés connues (certaines ont des majuscules). */
export function assertValidTemplateKey(key: string): void {
	const isKnown = Object.hasOwn(TEMPLATE_KEYS, key)
	if (!isKnown && (!KEY_PATTERN.test(key) || key.length > KEY_MAX_LENGTH)) {
		throw new InvalidTemplateError(
			`La clé n'est pas valide : lettres minuscules, chiffres et _ uniquement (${KEY_MAX_LENGTH} caractères maximum) 😕`,
		)
	}
}
