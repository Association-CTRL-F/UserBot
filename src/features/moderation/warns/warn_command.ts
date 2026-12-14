import { ContextMenuCommandBuilder, PermissionFlagsBits } from 'discord.js'
import { defineMessageContextMenu } from '../../../app/interactions/message_context_menu_command.ts'
import { deleteMessageAsBot } from '../../../shared/delete_message_as_bot.ts'
import { assertTargetAllowed } from '../assert_target_allowed.ts'
import { describeSanctionDmStatus } from '../describe_sanction_dm_status.ts'
import { ModerationInvalidInputError } from '../moderation_invalid_input_error.ts'
import { ModerationTargetNotFoundError } from '../moderation_target_not_found_error.ts'
import { runDeferredCommand } from '../run_deferred_command.ts'
import { sendSanctionDm } from '../send_sanction_dm.ts'
import { buildWarnDm } from './build_warn_dm.ts'
import { WarningRepository } from './warning_repository.ts'

const REASON = 'Salon commande-bot non respecté'
const DM_REASON =
	'Les commandes relatives au bot doivent être utilisées dans le salon dédié sauf si elles sont nécessaires à la discussion en cours.'

export const warnCommand = defineMessageContextMenu({
	kind: 'message-context',
	data: new ContextMenuCommandBuilder().setName('warn_command'),
	permission: PermissionFlagsBits.ModerateMembers,
	execute: async (interaction, context) => {
		const targetMessage = interaction.targetMessage
		await runDeferredCommand(interaction, { ephemeral: false }, async () => {
			if (targetMessage.author.bot) {
				throw new ModerationInvalidInputError('Tu ne peux pas avertir un bot 😕')
			}
			const member = await interaction.guild.members
				.fetch(targetMessage.author.id)
				.catch(() => null)
			if (member === null) {
				throw new ModerationTargetNotFoundError(
					"Je n'ai pas trouvé cet utilisateur, il n'est sans doute plus présent sur le serveur 😕",
				)
			}
			assertTargetAllowed(interaction.guild, interaction.member, member)

			const dmEmbed = await buildWarnDm(context, interaction.guild, DM_REASON)
			await new WarningRepository(context.db.moderation).create({
				discordId: member.id,
				username: member.user.username,
				avatar: member.user.avatar,
				executorId: interaction.user.id,
				executorUsername: interaction.user.username,
				reason: REASON,
				preuve: null,
				timestamp: Math.round(Date.now() / 1000),
			})
			const dmStatus = await sendSanctionDm(member.user, dmEmbed, context.logger)

			let deleteNote = ''
			try {
				await deleteMessageAsBot(targetMessage, context.caches)
			} catch (error) {
				context.logger.warn(
					{ error, messageId: targetMessage.id },
					"Suppression du message d'un membre averti impossible",
				)
				deleteNote = "ℹ️ Le message n'a pas pu être supprimé"
			}

			const notes = [describeSanctionDmStatus(dmStatus), deleteNote]
				.filter((note) => note !== '')
				.map((note) => `\n\n${note}`)
				.join('')
			await interaction.editReply({
				content: `⚠️ \`${member.user.tag}\` a reçu un avertissement\n\nRaison : ${REASON}${notes}`,
			})
		})
	},
})
