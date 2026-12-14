export type MessageDeleteExtra = {
	readonly channelId: string
	readonly count: number
}

/** Lit l'`extra` d'une entrée MessageDelete (salon et nombre de suppressions regroupées). */
export function readMessageDeleteExtra(extra: unknown): MessageDeleteExtra | null {
	if (typeof extra !== 'object' || extra === null) {
		return null
	}
	const channel: unknown = 'channel' in extra ? extra.channel : null
	const count: unknown = 'count' in extra ? extra.count : null
	if (
		typeof channel !== 'object' ||
		channel === null ||
		!('id' in channel) ||
		typeof channel.id !== 'string' ||
		typeof count !== 'number'
	) {
		return null
	}
	return { channelId: channel.id, count }
}
