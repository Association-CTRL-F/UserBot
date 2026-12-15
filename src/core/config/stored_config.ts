/** Configuration enregistrée en base par /setup ; `config` est validée par le schéma au chargement. */
export type StoredConfig = {
	readonly config: unknown
	readonly updatedBy: string | null
	readonly updatedAt: Date
}

/** Stockage de la configuration en base (la table `guild_config`, ou un faux en test). */
export type StoredConfigSource = {
	readonly find: (guildId: string) => Promise<StoredConfig | null>
	readonly save: (
		guildId: string,
		config: unknown,
		actorId: string | null,
		at: Date,
	) => Promise<void>
	readonly remove: (guildId: string) => Promise<void>
}
