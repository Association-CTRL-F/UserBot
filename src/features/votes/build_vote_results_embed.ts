import { EmbedBuilder } from 'discord.js'
import type { Embed } from 'discord.js'
import { buildVoteCountsDescription } from './build_vote_counts_description.ts'
import type { VoteCounts } from './build_vote_counts_description.ts'
import { PROPOSITION_FIELD_NAME } from './is_vote_message.ts'

const MISSING_PROPOSITION = '```Aucune proposition```'

/** Embed du vote avec les compteurs à jour ; la proposition et le reste de l'embed sont conservés. */
export function buildVoteResultsEmbed(source: Embed | undefined, counts: VoteCounts): EmbedBuilder {
	const proposition =
		source?.fields.find((field) => field.name === PROPOSITION_FIELD_NAME)?.value ??
		MISSING_PROPOSITION
	return (source ? EmbedBuilder.from(source) : new EmbedBuilder())
		.setColor(0x00ff00)
		.setDescription(buildVoteCountsDescription(counts))
		.setFields({ name: PROPOSITION_FIELD_NAME, value: proposition })
}
