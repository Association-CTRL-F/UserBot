import { AuditLogEvent } from 'discord.js'
import type { Message, User } from 'discord.js'
import { TtlMap } from '../../core/cache/ttl_map.ts'
import { decideDeleteAttribution } from './decide_delete_attribution.ts'
import { fetchAuditEntries } from './fetch_audit_entries.ts'
import { readMessageDeleteExtra } from './read_message_delete_extra.ts'
import { resolveAuditExecutor } from './resolve_audit_executor.ts'

const ATTRIBUTED_COUNTS_TTL_MS = 60 * 60 * 1000

/** Suppressions déjà attribuées par entrée d'audit (voir `decideDeleteAttribution`). */
const attributedCounts = new TtlMap<string, number>({ maxSize: 5_000 })

/**
 * Modérateur ayant supprimé ce message d'après le journal d'audit, ou `null` si l'auteur l'a
 * supprimé lui-même (aucune entrée) ou si l'attribution est impossible.
 */
export async function findMessageDeleteExecutor(message: Message<true>): Promise<User | null> {
	const entries = await fetchAuditEntries(message.guild, AuditLogEvent.MessageDelete)
	const now = Date.now()
	for (const entry of entries) {
		const extra = readMessageDeleteExtra(entry.extra)
		if (extra === null) {
			continue
		}
		if (entry.targetId !== message.author.id || extra.channelId !== message.channelId) {
			continue
		}
		const decision = decideDeleteAttribution({
			createdTimestamp: entry.createdTimestamp,
			count: extra.count,
			now,
			attributedCount: attributedCounts.get(entry.id),
		})
		attributedCounts.set(entry.id, decision.attributedCount, ATTRIBUTED_COUNTS_TTL_MS)
		if (decision.matched) {
			return resolveAuditExecutor(message.client, entry.executorId)
		}
	}
	return null
}
