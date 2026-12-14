import type { GuildConfig } from '../../core/config/guild_config_schema.ts'

export type BotSettingInput = {
	/** Texte de présence ; `off` (sans tenir compte de la casse) l'efface. */
	readonly presence: string | null
	readonly prefix: string | null
	readonly timeoutJoin: string | null
	readonly timezone: string | null
}

/**
 * Configuration candidate après `/setup bot` : seules les valeurs fournies sont remplacées.
 * Le résultat n'est pas validé ici, c'est le rôle de `ConfigStore.update`.
 */
export function applyBotSetting(
	config: Readonly<GuildConfig>,
	input: Readonly<BotSettingInput>,
): unknown {
	const presence = input.presence?.trim()
	return {
		...config,
		...(presence !== undefined && {
			richPresenceText: presence.toLowerCase() === 'off' ? '' : presence,
		}),
		...(input.timezone !== null && { timezone: input.timezone.trim() }),
		guild: {
			...config.guild,
			...(input.prefix !== null && { COMMANDS_PREFIX: input.prefix }),
			...(input.timeoutJoin !== null && { TIMEOUT_JOIN: input.timeoutJoin.trim() }),
		},
	}
}
