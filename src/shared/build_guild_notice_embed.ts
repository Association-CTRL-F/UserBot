import { EmbedBuilder } from 'discord.js'
import type { Guild } from 'discord.js'

/** Couleur des messages envoyés aux membres au nom du serveur (avertissements, sanctions…). */
const GUILD_NOTICE_COLOR = 0xc27c0e

/** Embed de message privé « au nom du serveur » : couleur et en-tête communs à la modération. */
export function buildGuildNoticeEmbed(guild: Guild): EmbedBuilder {
	const iconURL = guild.iconURL()
	return new EmbedBuilder()
		.setColor(GUILD_NOTICE_COLOR)
		.setAuthor(iconURL === null ? { name: guild.name } : { name: guild.name, iconURL })
}
