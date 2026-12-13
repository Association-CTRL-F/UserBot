import { InvalidCustomIdError } from './invalid_custom_id_error.ts'

const CUSTOM_ID_MAX_LENGTH = 100

/** Construit un customId `prefix:arg1:arg2` (limite Discord : 100 caractères). */
export function buildCustomId(prefix: string, ...args: readonly string[]): string {
	for (const part of [prefix, ...args]) {
		if (part === '' || part.includes(':')) {
			throw new InvalidCustomIdError(
				`Partie de customId invalide (« ${part} ») : elle doit être non vide et ne pas contenir « : »`,
			)
		}
	}
	const customId = [prefix, ...args].join(':')
	if (customId.length > CUSTOM_ID_MAX_LENGTH) {
		throw new InvalidCustomIdError(
			`customId trop long (${customId.length} caractères, maximum ${CUSTOM_ID_MAX_LENGTH})`,
		)
	}
	return customId
}
