import type { GiveawayStatus } from '../../core/database/tables/giveaways_table.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import type { Giveaway } from './giveaway.ts'

const STATUS_LABELS: Readonly<Record<GiveawayStatus, string>> = {
	draft: 'brouillon',
	running: 'en cours',
	drawing: 'tirage en cours',
	ended: 'terminé',
	cancelled: 'annulé',
	failed: 'en erreur',
}

/** Ligne de `/giveaway view` : `**#id** — statut — prix — fin <t:…:R>`. */
export function formatGiveawayLine(giveaway: Readonly<Giveaway>): string {
	const end =
		giveaway.endsAt === null ? '' : ` — fin ${formatDiscordTimestamp(giveaway.endsAt, true)}`
	return `**#${giveaway.id}** — ${STATUS_LABELS[giveaway.status]} — ${giveaway.prize}${end}`
}
