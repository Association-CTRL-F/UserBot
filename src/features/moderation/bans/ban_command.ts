import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../../app/interactions/slash_command.ts'
import { downloadProof } from '../download_proof.ts'
import { runDeferredCommand } from '../run_deferred_command.ts'
import { banMember } from './ban_member.ts'
import { buildBanDm } from './build_ban_dm.ts'
import { describeBanOutcome } from './describe_ban_outcome.ts'
import { ensureNotBanned } from './ensure_not_banned.ts'

const SECONDS_PER_DAY = 86_400
const AUDIT_REASON_MAX_LENGTH = 512

export const banCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('ban')
		.setDescription('Banni un membre')
		.addUserOption((option) =>
			option.setName('membre').setDescription('Membre ou Discord ID').setRequired(true),
		)
		.addStringOption((option) =>
			option
				.setName('raison')
				.setDescription('Raison du bannissement')
				.setMaxLength(400)
				.setRequired(true),
		)
		.addAttachmentOption((option) =>
			option.setName('preuve').setDescription('Preuve du bannissement'),
		)
		.addIntegerOption((option) =>
			option
				.setName('messages')
				.setDescription('Nombre de jours de messages à supprimer (0 à 7 inclus)')
				.addChoices(
					{ name: 'Ne pas supprimer', value: 0 },
					{ name: '1 jour', value: 1 },
					{ name: '2 jours', value: 2 },
					{ name: '3 jours', value: 3 },
					{ name: '4 jours', value: 4 },
					{ name: '5 jours', value: 5 },
					{ name: '6 jours', value: 6 },
					{ name: '7 jours', value: 7 },
				),
		),
	permission: PermissionFlagsBits.BanMembers,
	execute: async (interaction, context) => {
		const target = interaction.options.getUser('membre', true)
		const reason = interaction.options.getString('raison', true).trim()
		const proofAttachment = interaction.options.getAttachment('preuve')
		const days = interaction.options.getInteger('messages') ?? 0

		await runDeferredCommand(interaction, { ephemeral: false }, async () => {
			await ensureNotBanned(interaction.guild, target.id)
			const proof = await downloadProof(proofAttachment, context.logger)
			const result = await banMember({
				context,
				guild: interaction.guild,
				moderator: interaction.member,
				targetUserId: target.id,
				auditReason: `${interaction.user.tag} : ${reason}`.slice(
					0,
					AUDIT_REASON_MAX_LENGTH,
				),
				logReason: reason,
				deleteMessageSeconds: days * SECONDS_PER_DAY,
				dmEmbed: await buildBanDm(context, interaction.guild, reason),
				proof,
			})
			const notes = describeBanOutcome({
				result,
				hasProof: proofAttachment !== null,
				proofMissing: proofAttachment !== null && proof === null,
			})
			await interaction.editReply({
				content: `🔨 \`${target.tag}\` a été banni définitivement\n\nRaison : ${reason}${notes}`,
			})
		})
	},
})
