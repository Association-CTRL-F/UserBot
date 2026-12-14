/** Paramètre sélectionnable dans une option `type` de `/setup` : libellé affiché et clé de configuration. */
export type SettingChoice<TValue extends string> = {
	readonly name: string
	readonly value: TValue
}
