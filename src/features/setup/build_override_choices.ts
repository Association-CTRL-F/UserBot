import type { ConfigOverrideView } from '../../core/config/config_store.ts'
import { RESET_ALL_KEYS } from './reset_all_keys.ts'

export type OverrideChoice = {
	readonly name: string
	readonly value: string
}

const MAX_CHOICES = 25
const MAX_NAME_LENGTH = 100

/** Propositions de `/setup reset` : « tout » puis chaque clé en base contenant la saisie. */
export function buildOverrideChoices(
	overrides: readonly ConfigOverrideView[],
	query: string,
): OverrideChoice[] {
	const needle = query.trim().toLowerCase()
	const all: OverrideChoice[] =
		overrides.length === 0
			? []
			: [{ name: `Toutes les valeurs en base (${overrides.length})`, value: RESET_ALL_KEYS }]
	const keys = overrides.map((override) => ({
		name: `${override.key} — ${JSON.stringify(override.value)}`.slice(0, MAX_NAME_LENGTH),
		value: override.key,
	}))
	return [...all, ...keys]
		.filter(
			(choice) =>
				choice.value.toLowerCase().includes(needle) || choice.value === RESET_ALL_KEYS,
		)
		.slice(0, MAX_CHOICES)
}
