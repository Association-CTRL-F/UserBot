import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../../app/interactions/slash_command.ts'
import { runDeferredCommand } from '../run_deferred_command.ts'
import { BansLogRepository } from './bans_log_repository.ts'
import { buildUnbanLogEmbed } from './build_unban_log_embed.ts'
import { fetchBan } from './fetch_ban.ts'
import { NotBannedError } from './not_banned_error.ts'
import { postToBansLogChannel } from './post_to_bans_log_channel.ts'

export const unbanCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('unban')
		.setDescription("Lève le bannissement d'un utilisateur")
		.addUserOption((option) =>
			option.setName('id').setDescription('Utilisateur ou Discord ID').setRequired(true),
		),
	permission: PermissionFlagsBits.BanMembers,
	execute: async (interaction, context) => {
		const target = interaction.options.getUser('id', true)

		await runDeferredCommand(interaction, { ephemeral: false }, async () => {
			const ban = await fetchBan(interaction.guild, target.id)
			if (ban === null) {
				throw new NotBannedError("Cet utilisateur n'est pas banni 😬")
			}
			// `unban()` peut renvoyer null : on utilise l'utilisateur du ban déjà récupéré.
			await interaction.guild.members.unban(ban.user, `Débanni par ${interaction.user.tag}`)

			// `bans_logs` est lu par le site de modération comme la liste des bans en cours.
			let banLogCleared = true
			try {
				await new BansLogRepository(context.db.moderation).deleteByDiscordId(ban.user.id)
			} catch (error) {
				banLogCleared = false
				context.logger.error(
					{ error, userId: ban.user.id },
					'Suppression du bannissement dans bans_logs impossible',
				)
			}

			const logPosted = await postToBansLogChannel(context, interaction.guild, {
				embeds: [buildUnbanLogEmbed(interaction.user, ban.user)],
			})

			const notes = [
				banLogCleared
					? ''
					: "\n\n⚠️ Le ban n'a pas pu être retiré de la base de modération.",
				logPosted ? '' : "\n\n⚠️ Le log de levée de bannissement n'a pas pu être publié.",
			].join('')
			await interaction.editReply({
				content: `🔓 Le bannissement de \`${ban.user.tag}\` a été levé${notes}`,
			})
		})
	},
})
