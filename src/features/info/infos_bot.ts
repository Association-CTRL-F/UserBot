import { EmbedBuilder, version as discordVersion } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { formatElapsedTime } from '../../shared/format_elapsed_time.ts'

/** `/infos bot` : latence, uptime, préfixe et versions. */
export async function infosBot(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const { client } = interaction
	const embed = new EmbedBuilder()
		.setColor(0x3366ff)
		.setAuthor({
			name: `${client.user.username} (ID : ${client.user.id})`,
			iconURL: client.user.displayAvatarURL(),
		})
		.addFields(
			{ name: 'Latence API', value: `${client.ws.ping} ms` },
			{ name: 'Uptime', value: formatElapsedTime(client.readyAt) },
			{ name: 'Préfixe', value: `\`${context.config.current.guild.COMMANDS_PREFIX}\`` },
			{ name: 'Version', value: context.version },
			{ name: 'Version Discord.js', value: discordVersion },
		)
	await interaction.reply({ embeds: [embed] })
}
