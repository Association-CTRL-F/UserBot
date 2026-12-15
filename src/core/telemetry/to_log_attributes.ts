import type { Attributes } from '@opentelemetry/api'

function toAttributeValue(value: unknown): string | number | boolean | null {
	if (value === null || value === undefined) {
		return null
	}
	if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
		return value
	}
	if (typeof value === 'bigint') {
		return value.toString()
	}
	return JSON.stringify(value)
}

/** Contexte d'un log (déjà normalisé, erreurs comprises) en attributs OpenTelemetry plats. */
export function toLogAttributes(context: Readonly<Record<string, unknown>>): Attributes {
	const attributes: Attributes = {}
	for (const [key, value] of Object.entries(context)) {
		const converted = toAttributeValue(value)
		if (converted !== null) {
			attributes[key] = converted
		}
	}
	return attributes
}
