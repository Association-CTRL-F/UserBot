import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../../app/interactions/slash_command.ts'
import { MissingConfigurationError } from '../../../shared/missing_configuration_error.ts'
import {
	assertMediationChannelAvailable,
	createMediationThread,
} from './create_mediation_thread.ts'
import { describeMemberError } from './describe_member_error.ts'
import { formatMuteSummary } from './format_mute_summary.ts'
import type { MemberOutcome } from './format_mute_summary.ts'
import { muteMember } from './mute_member.ts'
import { resolveMuteTargetIds } from './resolve_mute_target_ids.ts'

const MINUTE_MS = 60_000

export const muteCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('mute')
		.setDescription('Mute un ou plusieurs membres avec persistance SQL')
		.addSubcommand((sub) =>
			sub
				.setName('member')
				.setDescription('Mute un membre')
				.addUserOption((option) =>
					option.setName('membre').setDescription('Membre').setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('raison')
						.setDescription('Raison')
						.setMaxLength(1000)
						.setRequired(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('durée')
						.setDescription('Durée en minutes')
						.setMinValue(1)
						.setMaxValue(525600)
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('thread')
						.setDescription('Créer un thread de médiation')
						.setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('members')
				.setDescription('Mute plusieurs membres')
				.addStringOption((option) =>
					option.setName('membres').setDescription('Mentions ou IDs').setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('raison')
						.setDescription('Raison')
						.setMaxLength(1000)
						.setRequired(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('durée')
						.setDescription('Durée en minutes')
						.setMinValue(1)
						.setMaxValue(525600)
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.ModerateMembers,
	execute: async (interaction, context) => {
		const mutedRoleId = context.config.current.guild.roles.MUTED_ROLE_ID
		if (mutedRoleId === null) {
			throw new MissingConfigurationError("Le rôle Muted n'est pas configuré.")
		}
		const ids = resolveMuteTargetIds(interaction)
		const reason = interaction.options.getString('raison', true).trim()
		const minutes = interaction.options.getInteger('durée', true)
		const withThread =
			interaction.options.getSubcommand() === 'member' &&
			interaction.options.getBoolean('thread', true)
		if (withThread) {
			assertMediationChannelAvailable(context, interaction.guild)
		}

		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const endsAt = new Date(Date.now() + minutes * MINUTE_MS)
		const outcomes: MemberOutcome[] = []
		let threadId: string | null = null

		for (const id of ids) {
			try {
				const result = await muteMember({
					context,
					moderator: interaction.member,
					memberId: id,
					mutedRoleId,
					reason,
					minutes,
					endsAt,
				})
				let note = result.note
				if (withThread) {
					try {
						threadId = (
							await createMediationThread({
								context,
								guild: interaction.guild,
								member: result.member,
								moderator: interaction.member,
								reason,
								minutes,
							})
						).id
					} catch (error) {
						context.logger.warn(
							{ error, memberId: id },
							'Création du fil de médiation impossible',
						)
						note = [note, 'fil de médiation non créé']
							.filter((part) => part !== null)
							.join(', ')
					}
				}
				outcomes.push({ label: result.member.user.tag, error: null, note })
			} catch (error) {
				outcomes.push({
					label: id,
					error: describeMemberError(error, context.logger, id),
					note: null,
				})
			}
		}

		const threadLine = threadId === null ? '' : `\n\nFil de médiation : <#${threadId}>`
		await interaction.editReply(
			`${formatMuteSummary('Mutes appliqués', outcomes)}${threadLine}`,
		)
	},
})
