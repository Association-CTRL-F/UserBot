import { PermissionFlagsBits } from 'discord.js'
import type { AuditLogEvent, Guild, GuildAuditLogsEntry } from 'discord.js'

/** Délai laissé à Discord pour publier l'entrée du journal d'audit. */
const AUDIT_LOG_DELAY_MS = 1_200
const AUDIT_LOG_LIMIT = 6

/**
 * Dernières entrées du journal d'audit pour un type d'action, après un court délai. Renvoie une
 * liste vide si le bot n'a pas ViewAuditLog ou si la lecture échoue : l'attribution est facultative.
 */
export async function fetchAuditEntries(
	guild: Guild,
	type: AuditLogEvent,
): Promise<readonly GuildAuditLogsEntry[]> {
	if (guild.members.me?.permissions.has(PermissionFlagsBits.ViewAuditLog) !== true) {
		return []
	}
	await new Promise((resolve) => setTimeout(resolve, AUDIT_LOG_DELAY_MS))
	const logs = await guild.fetchAuditLogs({ type, limit: AUDIT_LOG_LIMIT }).catch(() => null)
	return logs === null ? [] : [...logs.entries.values()]
}
