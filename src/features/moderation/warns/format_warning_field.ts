import { formatDiscordTimestamp } from '../../../shared/format_discord_timestamp.ts'
import type { Warning } from './warning_repository.ts'

/** Champ d'embed d'un avertissement, au format historique de `/warns view`. */
export function formatWarningField(warning: Readonly<Warning>): {
	readonly name: string
	readonly value: string
} {
	const warnedBy =
		[warning.executorUsername, warning.executorId].find(
			(value) => value !== null && value !== '',
		) ?? 'Inconnu'
	const date =
		warning.timestamp === null ? '' : ` - ${formatDiscordTimestamp(warning.timestamp * 1000)}`
	const proof = warning.preuve ? `\nPreuve : <${warning.preuve}>` : ''
	return {
		name: `Avertissement #${warning.id}`,
		value: `Par ${warnedBy}${date}\nRaison : ${warning.reason ?? 'Aucune'}${proof}`.slice(
			0,
			1024,
		),
	}
}
