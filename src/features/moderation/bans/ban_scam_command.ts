import { ContextMenuCommandBuilder, PermissionFlagsBits } from 'discord.js'
import { defineUserContextMenu } from '../../../app/interactions/user_context_menu_command.ts'
import { buildScamBanDm } from '../../spam/build_scam_ban_dm.ts'
import { TemplateRepository } from '../../templates/template_repository.ts'
import { ModerationTargetNotFoundError } from '../moderation_target_not_found_error.ts'
import { runDeferredCommand } from '../run_deferred_command.ts'
import { banMember } from './ban_member.ts'
import { describeBanOutcome } from './describe_ban_outcome.ts'
import { ensureNotBanned } from './ensure_not_banned.ts'

const REASON = 'compte compromis'
const ONE_DAY_SECONDS = 86_400

export const banScamCommand = defineUserContextMenu({
	kind: 'user-context',
	data: new ContextMenuCommandBuilder().setName('ban_scam'),
	permission: PermissionFlagsBits.BanMembers,
	execute: async (interaction, context) => {
		await runDeferredCommand(interaction, { ephemeral: true }, async () => {
			const member = await interaction.guild.members
				.fetch(interaction.targetUser.id)
				.catch(() => null)
			if (member === null) {
				throw new ModerationTargetNotFoundError(
					"Je n'ai pas trouvé cet utilisateur, vérifie la mention ou l'ID 😕",
				)
			}
			await ensureNotBanned(interaction.guild, member.id)
			const result = await banMember({
				context,
				guild: interaction.guild,
				moderator: interaction.member,
				targetUserId: member.id,
				auditReason: `${interaction.user.tag} : ${REASON}`,
				logReason: REASON,
				deleteMessageSeconds: ONE_DAY_SECONDS,
				dmEmbed: await buildScamBanDm(
					interaction.guild,
					new TemplateRepository(context.db.userbot),
				),
			})
			const notes = describeBanOutcome({ result, hasProof: false, proofMissing: false })
			await interaction.editReply({
				content: `🔨 \`${member.user.tag}\` a été banni définitivement\n\nRaison : ${REASON}${notes}`,
			})
		})
	},
})
