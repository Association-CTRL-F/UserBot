import type { ChatInputCommandInteraction } from 'discord.js'
import { parseDuration } from '../../shared/parse_duration.ts'
import { InvalidGiveawayError } from './invalid_giveaway_error.ts'

const MIN_DURATION_MS = 60_000

export type GiveawayOptions = {
	readonly prize: string
	readonly winnerCount: number
	readonly channelId: string
	readonly durationMs: number
}

/** Lit et valide les options communes à `/giveaway create` et `/giveaway edit`. */
export function readGiveawayOptions(
	interaction: ChatInputCommandInteraction<'cached'>,
): GiveawayOptions {
	const durationMs = parseDuration(interaction.options.getString('durée', true))
	if (durationMs === null || durationMs < MIN_DURATION_MS) {
		throw new InvalidGiveawayError("La durée minimale est d'une minute.")
	}
	return {
		prize: interaction.options.getString('prix', true).trim(),
		winnerCount: interaction.options.getInteger('gagnants', true),
		channelId: interaction.options.getChannel('salon', true).id,
		durationMs,
	}
}
