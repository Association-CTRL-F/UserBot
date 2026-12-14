export type SpamAttachmentRef = {
	readonly name: string
	readonly channelId: string
}

const MAX_NAMES_PER_CHANNEL = 4

function plural(count: number, word: string): string {
	return `${count} ${word}${count > 1 ? 's' : ''}`
}

/** Noms des fichiers d'un salon, regroupés : `image.png ×3, notice.pdf`. */
function describeNames(names: readonly string[]): string {
	const counts = new Map<string, number>()
	for (const name of names) {
		counts.set(name, (counts.get(name) ?? 0) + 1)
	}
	const parts = [...counts].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name))
	const shown = parts.slice(0, MAX_NAMES_PER_CHANNEL).join(', ')
	return parts.length > MAX_NAMES_PER_CHANNEL ? `${shown}, …` : shown
}

/**
 * Résume les pièces jointes d'un spam, une ligne par salon (ordre d'apparition) :
 * `• <#id> : 3 fichiers — image.png ×3`.
 */
export function summarizeSpamAttachments(attachments: readonly SpamAttachmentRef[]): string[] {
	const byChannel = new Map<string, string[]>()
	for (const attachment of attachments) {
		const names = byChannel.get(attachment.channelId) ?? []
		names.push(attachment.name)
		byChannel.set(attachment.channelId, names)
	}
	return [...byChannel].map(
		([channelId, names]) =>
			`• <#${channelId}> : ${plural(names.length, 'fichier')} — ${describeNames(names)}`,
	)
}
