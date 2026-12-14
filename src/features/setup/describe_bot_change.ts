import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import { escapeInlineCode } from '../info/escape_inline_code.ts'

function show(value: string): string {
	return value === '' ? '*aucune*' : `\`${escapeInlineCode(value)}\``
}

/** Lignes « paramètre : ancienne valeur → nouvelle valeur » pour les réglages du bot modifiés. */
export function describeBotChange(
	before: Readonly<GuildConfig>,
	after: Readonly<GuildConfig>,
): readonly string[] {
	const fields = [
		['Présence', before.richPresenceText, after.richPresenceText],
		['Préfixe', before.guild.COMMANDS_PREFIX, after.guild.COMMANDS_PREFIX],
		['Durée du rôle nouveau membre', before.guild.TIMEOUT_JOIN, after.guild.TIMEOUT_JOIN],
		['Fuseau horaire', before.timezone, after.timezone],
	] as const
	return fields
		.filter(([, previous, next]) => previous !== next)
		.map(([label, previous, next]) => `${label} : ${show(previous)} → ${show(next)}`)
}
