import { TEMPLATE_KEYS } from '../templates/template_keys.ts'

/** Clés de modèles que le bot utilise et qui ne figurent pas parmi `availableKeys`. */
export function findMissingTemplateKeys(availableKeys: Iterable<string>): readonly string[] {
	const available = new Set(availableKeys)
	return Object.keys(TEMPLATE_KEYS).filter((key) => !available.has(key))
}
