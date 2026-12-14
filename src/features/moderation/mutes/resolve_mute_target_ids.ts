import type { ChatInputCommandInteraction } from 'discord.js'
import { parseMemberIds } from './parse_member_ids.ts'

/** Identifiants ciblés par `/mute` ou `/unmute` : sous-commande `member` (1 membre) ou `members` (liste libre). */
export function resolveMuteTargetIds(
	interaction: ChatInputCommandInteraction<'cached'>,
): readonly string[] {
	return interaction.options.getSubcommand() === 'member'
		? [interaction.options.getUser('membre', true).id]
		: parseMemberIds(interaction.options.getString('membres', true))
}
