import { EmbedBuilder } from 'discord.js'

/** Embed commun à toutes les étapes d'une partie de shifumi. */
export function buildShifumiEmbed(description: string): EmbedBuilder {
	return new EmbedBuilder()
		.setColor(0x1abc9c)
		.setTitle('Shifumi!')
		.setDescription(description)
		.setThumbnail('attachment://shifumi.png')
}
