import type { Giveaway } from './giveaway.ts'
import { GiveawayNotFoundError } from './giveaway_not_found_error.ts'
import type { GiveawayRepository } from './giveaway_repository.ts'

export async function requireGiveaway(
	repository: GiveawayRepository,
	id: string,
	guildId: string,
): Promise<Giveaway> {
	const giveaway = await repository.get(id, guildId)
	if (giveaway === null) {
		throw new GiveawayNotFoundError('Giveaway introuvable.')
	}
	return giveaway
}
