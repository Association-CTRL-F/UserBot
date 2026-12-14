export type MessageLink = {
	readonly channelId: string
	readonly messageId: string
}

export type ParsedMessageLinks = {
	/** Liens à citer : même serveur, hors `<…>`, sans doublon, limités à `maxLinks`. */
	readonly links: readonly MessageLink[]
	/** Le contenu ne contient rien d'autre que des liens de message. */
	readonly onlyLinks: boolean
	/** Au moins un lien du contenu ne sera pas cité (autre serveur, entre `<…>`, au-delà de la limite). */
	readonly hasIgnoredLinks: boolean
}

export const MAX_QUOTES_PER_MESSAGE = 5

const MESSAGE_LINK =
	/<?https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/channels\/(\d{17,20})\/(\d{17,20})\/(\d{17,20})>?/g

/** Repère les liens vers des messages Discord du serveur `guildId` dans un contenu. */
export function parseMessageLinks(
	content: string,
	guildId: string,
	maxLinks: number = MAX_QUOTES_PER_MESSAGE,
): ParsedMessageLinks {
	const links = new Map<string, MessageLink>()
	let hasIgnoredLinks = false
	for (const match of content.matchAll(MESSAGE_LINK)) {
		const [raw, linkGuildId, channelId, messageId] = match
		if (channelId === undefined || messageId === undefined) {
			continue
		}
		const isWrapped = raw.startsWith('<') && raw.endsWith('>')
		if (linkGuildId !== guildId || isWrapped) {
			hasIgnoredLinks = true
			continue
		}
		const key = `${channelId}/${messageId}`
		if (links.has(key)) {
			continue
		}
		if (links.size >= maxLinks) {
			hasIgnoredLinks = true
			continue
		}
		links.set(key, { channelId, messageId })
	}
	return {
		links: [...links.values()],
		onlyLinks: content.replace(MESSAGE_LINK, '').trim() === '' && content.trim() !== '',
		hasIgnoredLinks,
	}
}
