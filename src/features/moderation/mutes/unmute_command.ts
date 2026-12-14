import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../../app/interactions/slash_command.ts'
import { MissingConfigurationError } from '../../../shared/missing_configuration_error.ts'
import { describeMemberError } from './describe_member_error.ts'
import { formatMuteSummary } from './format_mute_summary.ts'
import type { MemberOutcome } from './format_mute_summary.ts'
import { resolveMuteTargetIds } from './resolve_mute_target_ids.ts'
import { unmuteMember } from './unmute_member.ts'

export const unmuteCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('unmute')
		.setDescription('Lève un ou plusieurs mutes')
		.addSubcommand((sub) =>
			sub
				.setName('member')
				.setDescription("Lève le mute d'un membre")
				.addUserOption((option) =>
					option.setName('membre').setDescription('Membre').setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('members')
				.setDescription('Lève plusieurs mutes')
				.addStringOption((option) =>
					option.setName('membres').setDescription('Mentions ou IDs').setRequired(true),
				),
		),
	permission: PermissionFlagsBits.ModerateMembers,
	execute: async (interaction, context) => {
		const mutedRoleId = context.config.current.guild.roles.MUTED_ROLE_ID
		if (mutedRoleId === null) {
			throw new MissingConfigurationError("Le rôle Muted n'est pas configuré.")
		}
		const ids = resolveMuteTargetIds(interaction)

		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const outcomes: MemberOutcome[] = []
		for (const id of ids) {
			try {
				const result = await unmuteMember({
					context,
					guild: interaction.guild,
					moderator: interaction.member,
					memberId: id,
					mutedRoleId,
				})
				outcomes.push({ label: result.label, error: null, note: result.note })
			} catch (error) {
				outcomes.push({
					label: id,
					error: describeMemberError(error, context.logger, id),
					note: null,
				})
			}
		}
		await interaction.editReply(formatMuteSummary('Mutes levés', outcomes))
	},
})
