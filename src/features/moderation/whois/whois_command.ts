import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../../app/interactions/slash_command.ts'
import { formatDiscordTimestamp } from '../../../shared/format_discord_timestamp.ts'
import { formatElapsedTime } from '../../../shared/format_elapsed_time.ts'
import { BansLogRepository } from '../bans/bans_log_repository.ts'
import { ModerationTargetNotFoundError } from '../moderation_target_not_found_error.ts'
import { WarningRepository } from '../warns/warning_repository.ts'
import { DemandesLogRepository } from './demandes_log_repository.ts'
import { formatMemberHistory } from './format_member_history.ts'

export const whoisCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('whois')
		.setDescription('Donne des infos sur soi ou un autre utilisateur')
		.addUserOption((option) => option.setName('membre').setDescription('Membre')),
	permission: PermissionFlagsBits.ModerateMembers,
	execute: async (interaction, context) => {
		const user = interaction.options.getUser('membre') ?? interaction.user
		const member = await interaction.guild.members.fetch(user.id).catch(() => null)
		if (member === null) {
			throw new ModerationTargetNotFoundError(
				"Je n'ai pas trouvé cet utilisateur, vérifie la mention ou l'ID 😕",
			)
		}

		const [warnings, bans, unbanRequests] = await Promise.all([
			new WarningRepository(context.db.moderation).countByDiscordId(user.id),
			new BansLogRepository(context.db.moderation).countByDiscordId(user.id),
			new DemandesLogRepository(context.db.moderation).countByDiscordId(user.id),
		])

		const embed = new EmbedBuilder()
			.setColor(member.displayColor || 0x2f3136)
			.setAuthor({
				name: `${member.displayName} (ID : ${member.id})`,
				iconURL: member.user.displayAvatarURL(),
			})
			.addFields(
				{ name: "Compte de l'utilisateur", value: member.user.tag, inline: true },
				{
					name: 'Compte créé le',
					value: formatDiscordTimestamp(member.user.createdAt),
					inline: true,
				},
				{
					name: 'Âge du compte',
					value: formatElapsedTime(member.user.createdAt),
					inline: true,
				},
				{ name: 'Mention', value: member.toString(), inline: true },
				{
					name: 'Serveur rejoint le',
					value: member.joinedAt ? formatDiscordTimestamp(member.joinedAt) : 'Inconnu',
					inline: true,
				},
				{
					name: 'Est sur le serveur depuis',
					value: member.joinedAt ? formatElapsedTime(member.joinedAt) : 'Inconnu',
					inline: true,
				},
				{
					name: 'Historique',
					value: formatMemberHistory({ warnings, bans, unbanRequests }),
					inline: false,
				},
			)
		if (member.premiumSince) {
			embed.addFields({
				name: 'Boost Nitro depuis',
				value: formatElapsedTime(member.premiumSince),
				inline: true,
			})
		}

		await interaction.reply({ embeds: [embed] })
	},
})
