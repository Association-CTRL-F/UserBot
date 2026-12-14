import type { GuildConfig } from '../../core/config/guild_config_schema.ts'

/** Ce qui distingue « hors-sujet » de « spam » : textes et titres, le déroulement est commun. */
export type OffTopicVariant = {
	/** Titre des embeds (message privé et log). */
	readonly title: string
	/** Texte du message privé envoyé à l'auteur ; peut refuser si une configuration manque. */
	readonly buildDescription: (config: Readonly<GuildConfig>) => string
	readonly refusalForBot: string
	readonly refusalForSelf: string
	readonly dmBlocked: string
	readonly success: string
}
