import type { ConfigOverrideView } from '../../core/config/config_store.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'

function formatValue(value: unknown): string {
	return value === undefined ? 'absente' : `\`${JSON.stringify(value)}\``
}

function describeOverride(override: Readonly<ConfigOverrideView>): string {
	const author = override.updatedBy === null ? '' : ` par <@${override.updatedBy}>`
	return `- \`${override.key}\` : ${formatValue(override.value)} (config.json : ${formatValue(override.fileValue)})${author}, ${formatDiscordTimestamp(override.updatedAt, true)}`
}

/** Texte de `/setup view` sur les valeurs enregistrées en base, prioritaires sur config.json. */
export function describeConfigOverrides(overrides: readonly ConfigOverrideView[]): string {
	if (overrides.length === 0) {
		return 'Aucune valeur en base : toute la configuration vient de config.json.'
	}
	return [
		`${overrides.length} valeur(s) en base, prioritaire(s) sur config.json (\`/setup reset\` pour revenir au fichier) :`,
		...overrides.map(describeOverride),
	].join('\n')
}
