import { EmbedBuilder } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { formatElapsedTime } from '../../shared/format_elapsed_time.ts'
import { describeGuildLevel } from './describe_guild_level.ts'

/** `/infos server` : informations générales du serveur. */
export async function infosServer(
	interaction: ChatInputCommandInteraction<'cached'>,
): Promise<void> {
	const { guild } = interaction
	const members = `${guild.memberCount}${guild.maximumMembers === null ? '' : `/${guild.maximumMembers}`}`
	const embed = new EmbedBuilder()
		.setColor(0x3366ff)
		.setAuthor({
			name: `${guild.name} (ID : ${guild.id})`,
			iconURL: guild.iconURL() ?? undefined,
		})
		.addFields(
			{
				name: 'Date de création',
				value: formatDiscordTimestamp(guild.createdAt),
				inline: true,
			},
			{ name: 'Âge du serveur', value: formatElapsedTime(guild.createdAt), inline: true },
			{ name: 'Rôle le plus élevé', value: guild.roles.highest.toString(), inline: true },
			{ name: 'Nombre de membres', value: members, inline: true },
			{ name: "Nombre d'émojis", value: `${guild.emojis.cache.size}`, inline: true },
			{ name: 'Nombre de salons', value: `${guild.channels.cache.size}`, inline: true },
			{
				name: 'Niveau de vérification',
				value: describeGuildLevel('verification', guild.verificationLevel),
				inline: true,
			},
			{ name: 'A2F', value: describeGuildLevel('mfa', guild.mfaLevel), inline: true },
			{
				name: 'Niveau Boost Nitro',
				value: describeGuildLevel('boost', guild.premiumTier),
				inline: true,
			},
		)
	await interaction.reply({ embeds: [embed] })
}
