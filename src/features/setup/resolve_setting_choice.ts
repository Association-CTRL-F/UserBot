import type { SettingChoice } from './setting_choice.ts'
import { UnknownSettingError } from './unknown_setting_error.ts'

/** Retrouve le paramètre choisi ; lève `UnknownSettingError` si la clé n'est pas proposée. */
export function resolveSettingChoice<TValue extends string>(
	choices: readonly SettingChoice<TValue>[],
	value: string,
): SettingChoice<TValue> {
	const choice = choices.find((candidate) => candidate.value === value)
	if (choice === undefined) {
		throw new UnknownSettingError(`Le paramètre « ${value} » n'existe pas.`)
	}
	return choice
}
