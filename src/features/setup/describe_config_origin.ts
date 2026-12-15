import type { ConfigOrigin } from '../../core/config/config_store.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'

const MAX_LISTED_KEYS = 30

/** Texte de `/setup view` sur l'origine de la configuration en vigueur. */
export function describeConfigOrigin(origin: Readonly<ConfigOrigin>): string {
	if (origin.kind === 'file') {
		return 'Configuration lue dans config.json : aucune configuration en base.'
	}
	const author = origin.updatedBy === null ? '' : ` par <@${origin.updatedBy}>`
	const lines = [
		`Configuration **en base**, enregistrée par /setup${author} ${formatDiscordTimestamp(origin.updatedAt, true)}. config.json est ignoré ; \`/setup reset\` pour y revenir.`,
	]
	if (origin.differsFromFile.length === 0) {
		lines.push('Elle est identique à config.json.')
	} else {
		const listed = origin.differsFromFile.slice(0, MAX_LISTED_KEYS).map((key) => `- \`${key}\``)
		const more = origin.differsFromFile.length - listed.length
		lines.push(
			`Valeurs différentes de config.json (${origin.differsFromFile.length}) :`,
			...listed,
			...(more > 0 ? [`… et ${more} autre(s)`] : []),
		)
	}
	return lines.join('\n')
}
