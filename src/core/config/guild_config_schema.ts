import { z } from 'zod'

const DISCORD_ID = /^\d{17,20}$/

const discordId = z.string().regex(DISCORD_ID, 'doit être un identifiant Discord valide')

/** Identifiant facultatif : absent, `null` ou chaîne vide donnent `null`. */
const optionalId = z
	.union([z.null(), z.literal(''), discordId])
	.transform((value) => (value === '' ? null : value))
	.prefault(null)

/** Liste d'identifiants : chaîne séparée par des virgules ou tableau, dédoublonnée en mémoire. */
const idList = z
	.union([z.null(), z.string(), z.array(z.string())])
	.transform((value) => {
		const items = value === null ? [] : Array.isArray(value) ? value : value.split(',')
		return [...new Set(items.map((item) => item.trim()).filter((item) => item !== ''))]
	})
	.pipe(z.array(discordId))
	.readonly()
	.prefault('')

function isValidTimezone(timezone: string): boolean {
	try {
		new Intl.DateTimeFormat('fr-FR', { timeZone: timezone })
		return true
	} catch {
		return false
	}
}

const channelsSchema = z.object({
	LEAVE_JOIN_CHANNEL_ID: optionalId,
	REPORT_CHANNEL_ID: optionalId,
	LOGS_MESSAGES_CHANNEL_ID: optionalId,
	LOGS_BANS_CHANNEL_ID: optionalId,
	LOGS_ROLES_CHANNEL_ID: optionalId,
	MEDIATION_CHANNEL_ID: optionalId,
	CONFIG_CHANNEL_ID: optionalId,
	UPGRADE_CHANNEL_ID: optionalId,
	BLABLA_CHANNEL_ID: optionalId,
	BP_CHANNEL_ID: optionalId,
})

const rolesSchema = z.object({
	MEMBER_ROLE_ID: optionalId,
	JOIN_ROLE_ID: optionalId,
	MUTED_ROLE_ID: optionalId,
	STAFF_EDITEURS_ROLE_ID: optionalId,
	MODO_ROLE_ID: optionalId,
	CERTIF_ROLE_ID: optionalId,
})

const managersSchema = z.object({
	VOICE_MANAGER_CHANNELS_IDS: idList,
	NOLOGS_MANAGER_CHANNELS_IDS: idList,
	NOTEXT_MANAGER_CHANNELS_IDS: idList,
	THREADS_MANAGER_CHANNELS_IDS: idList,
})

export const guildConfigSchema = z.object({
	timezone: z
		.string()
		.refine(isValidTimezone, 'doit être un fuseau horaire valide')
		.default('Europe/Paris'),
	richPresenceText: z.string().default(''),
	guild: z.object({
		GUILD_ID: discordId,
		// Conservé tel quel pour l'instant : sera validé lors du portage de la modération.
		TIMEOUT_JOIN: z.string().default('30m'),
		COMMANDS_PREFIX: z
			.string()
			.min(1, 'doit contenir entre 1 et 5 caractères')
			.max(5, 'doit contenir entre 1 et 5 caractères')
			.default('!'),
		channels: channelsSchema.prefault({}),
		roles: rolesSchema.prefault({}),
		managers: managersSchema.prefault({}),
	}),
})

export type GuildConfig = z.infer<typeof guildConfigSchema>
