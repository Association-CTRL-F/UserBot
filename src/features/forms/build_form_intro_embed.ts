import { EmbedBuilder } from 'discord.js'
import type { Guild } from 'discord.js'

const FIELD_MAX_LENGTH = 1024
const TRUNCATION_MARK = ' [...]'
const NO_DESCRIPTION = 'Aucune précision fournie.'

type IntroOptions = {
	readonly guild: Guild
	readonly title: string
	readonly channelMention: string | null
	readonly description: string
}

/** Embed d'introduction envoyé avant le formulaire (précisions plafonnées à 1024 caractères). */
export function buildFormIntroEmbed(options: Readonly<IntroOptions>): EmbedBuilder {
	const text = options.description.trim()
	const details =
		text === ''
			? NO_DESCRIPTION
			: text.length <= FIELD_MAX_LENGTH
				? text
				: `${text.slice(0, FIELD_MAX_LENGTH - TRUNCATION_MARK.length)}${TRUNCATION_MARK}`
	const embed = new EmbedBuilder()
		.setColor('#C27C0E')
		.setTitle(options.title)
		.setAuthor({
			name: options.guild.name,
			iconURL: options.guild.iconURL() ?? undefined,
			url:
				options.guild.vanityURLCode === null
					? undefined
					: `https://discord.gg/${options.guild.vanityURLCode}`,
		})
	if (options.channelMention !== null) {
		embed.addFields({
			name: 'Salon dans lequel renvoyer le formulaire complété',
			value: options.channelMention,
		})
	}
	return embed.addFields({ name: 'Précisions', value: details })
}
