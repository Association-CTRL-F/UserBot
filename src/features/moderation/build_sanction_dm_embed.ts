import type { EmbedBuilder, Guild } from 'discord.js'
import { buildGuildNoticeEmbed } from '../../shared/build_guild_notice_embed.ts'

type SanctionDmInput = {
	readonly guild: Guild
	readonly title: string
	readonly description: string
	readonly fields?: readonly { readonly name: string; readonly value: string }[]
}

/** Message privé de sanction (avertissement, mute, ban…) au nom du serveur. */
export function buildSanctionDmEmbed(input: Readonly<SanctionDmInput>): EmbedBuilder {
	const embed = buildGuildNoticeEmbed(input.guild)
		.setTitle(input.title)
		.setDescription(input.description)
	if (input.fields !== undefined && input.fields.length > 0) {
		embed.addFields(input.fields.map((field) => ({ ...field })))
	}
	return embed
}
