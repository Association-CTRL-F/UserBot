import type { AffiliateLinkResult } from './affiliate_link_result.ts'

const MESSAGE_LIMIT = 2000
const URL_PREVIEW_LIMIT = 100
const REASON_LIMIT = 200

function truncate(text: string, limit: number): string {
	return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`
}

function formatLine(result: Readonly<AffiliateLinkResult>): string {
	if (result.ok) {
		return `<${result.shortUrl}>`
	}
	return `❌ ${truncate(result.longUrl, URL_PREVIEW_LIMIT)} : ${truncate(result.reason, REASON_LIMIT)}`
}

/** Une ligne par lien (lien court entre chevrons ou raison de l'échec), en messages de 2000 caractères au plus. */
export function formatAffiliateReplies(results: readonly AffiliateLinkResult[]): readonly string[] {
	const messages: string[] = []
	let current = ''
	for (const line of results.map(formatLine)) {
		const next = current === '' ? line : `${current}\n${line}`
		if (next.length > MESSAGE_LIMIT && current !== '') {
			messages.push(current)
			current = line
		} else {
			current = next
		}
	}
	if (current !== '') {
		messages.push(current)
	}
	return messages
}
