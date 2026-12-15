import { redactDiscordUrl } from './redact_discord_url.ts'

const API_PREFIX = /^\/api\/v\d+/
const SNOWFLAKE = /\/\d{15,21}(?=\/|$|\?)/g
const REACTION_EMOJI = /\/reactions\/[^/?]+/g

function decodeSegments(path: string): string {
	return path
		.split('/')
		.map((segment) => {
			try {
				return decodeURIComponent(segment)
			} catch {
				return segment
			}
		})
		.join('/')
}

/**
 * Nom lisible et peu varié d'un appel HTTP pour les traces : `POST /channels/:id/messages` pour
 * l'API Discord (identifiants, emojis et jetons remplacés), `GET hôte` pour le reste.
 */
export function discordRequestName(method: string, origin: string, path: string): string {
	let host: string
	try {
		host = new URL(origin).host
	} catch {
		return method
	}
	if (host !== 'discord.com' && !host.endsWith('.discord.com')) {
		return `${method} ${host}`
	}
	const route = decodeSegments(redactDiscordUrl(path.split('?')[0] ?? ''))
		.replace(API_PREFIX, '')
		.replace(REACTION_EMOJI, '/reactions/:emoji')
		.replace(SNOWFLAKE, '/:id')
	return `${method} ${route}`
}
