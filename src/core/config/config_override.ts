/** Valeur de configuration enregistrée en base, prioritaire sur celle de config.json. */
export type ConfigOverride = {
	/** Clé pointée, par exemple `guild.channels.REPORT_CHANNEL_ID`. */
	readonly key: string
	readonly value: unknown
	readonly updatedBy: string | null
	readonly updatedAt: Date
}

export type ConfigOverrideChanges = {
	readonly upserts: ReadonlyMap<string, unknown>
	readonly deletes: readonly string[]
}

/** Stockage des surcharges (la table `guild_config_overrides`, ou un faux en test). */
export type ConfigOverrideSource = {
	readonly list: (guildId: string) => Promise<readonly ConfigOverride[]>
	readonly save: (
		guildId: string,
		changes: Readonly<ConfigOverrideChanges>,
		actorId: string | null,
		at: Date,
	) => Promise<void>
}
