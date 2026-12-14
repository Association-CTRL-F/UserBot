import type { AuditLogEvent, Guild, GuildAuditLogsEntry } from 'discord.js'
import { fetchAuditEntries } from './fetch_audit_entries.ts'

const MAX_ENTRY_AGE_MS = 10_000

/** Entrée récente du journal d'audit pour un (dé)bannissement de ce membre, ou `null`. */
export async function findBanAuditEntry(
	guild: Guild,
	type: AuditLogEvent.MemberBanAdd | AuditLogEvent.MemberBanRemove,
	targetUserId: string,
): Promise<GuildAuditLogsEntry | null> {
	const entries = await fetchAuditEntries(guild, type)
	const now = Date.now()
	return (
		entries.find(
			(entry) =>
				entry.targetId === targetUserId && now - entry.createdTimestamp < MAX_ENTRY_AGE_MS,
		) ?? null
	)
}
