import {
	ContextMenuCommandBuilder,
	EmbedBuilder,
	MessageFlags,
	PermissionFlagsBits,
} from 'discord.js'
import { defineUserContextMenu } from '../../app/interactions/user_context_menu_command.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { fetchMemberOrNull } from '../../shared/fetch_member_or_null.ts'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'

const LOG_COLOR = 0x00ff00

export const giveMemberRoleCommand = defineUserContextMenu({
	kind: 'user-context',
	data: new ContextMenuCommandBuilder().setName('give_member_role'),
	permission: PermissionFlagsBits.ManageRoles,
	execute: async (interaction, context) => {
		const { roles, channels } = context.config.current.guild
		if (roles.MEMBER_ROLE_ID === null) {
			throw new MissingConfigurationError("Le rôle membre n'est pas configuré 😕")
		}
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })

		const memberRole = await interaction.guild.roles.fetch(roles.MEMBER_ROLE_ID)
		if (memberRole === null) {
			throw new MissingConfigurationError('Impossible de récupérer le rôle membre 😕')
		}
		const target = await fetchMemberOrNull(interaction.guild, interaction.targetUser.id)
		if (target === null) {
			throw new ActionNotAllowedError(
				"Je n'ai pas trouvé cet utilisateur, vérifie la mention ou l'ID 😕",
			)
		}
		if (target.user.bot) {
			throw new ActionNotAllowedError('Tu ne peux pas ajouter le rôle membre à un bot 😕')
		}
		if (target.id === interaction.user.id) {
			throw new ActionNotAllowedError("Tu ne peux pas t'ajouter le rôle membre 😕")
		}
		if (target.roles.cache.has(memberRole.id)) {
			throw new ActionNotAllowedError(`${target.toString()} a déjà le rôle membre 😕`)
		}
		if (!memberRole.editable) {
			throw new MissingConfigurationError(
				'Je ne peux pas attribuer le rôle membre : il est au-dessus de mon rôle 😕',
			)
		}

		await target.roles.add(memberRole, `Rôle membre ajouté par ${interaction.user.tag}`)

		const logsChannel = resolveSendableChannel(
			interaction.guild,
			channels.LOGS_ROLES_CHANNEL_ID,
		)
		await logsChannel?.send({
			embeds: [
				new EmbedBuilder()
					.setColor(LOG_COLOR)
					.setTitle('Rôle membre ajouté')
					.setDescription(`${target.toString()} a reçu le rôle ${memberRole.toString()}.`)
					.setAuthor({
						name: formatDisplayNameAndId(interaction.user, interaction.member),
						iconURL: interaction.user.displayAvatarURL(),
					})
					.setTimestamp(new Date()),
			],
		})
		await interaction.editReply({ content: `Rôle membre ajouté à ${target.toString()} 👌` })
	},
})
