import { PermissionFlagsBits } from 'discord.js'
import { defineStringSelect } from '../../app/interactions/define_string_select.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { fetchMemberOrNull } from '../../shared/fetch_member_or_null.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { buildStaffRolesLogEmbed } from './build_staff_roles_log_embed.ts'
import { computeStaffRoleChanges } from './compute_staff_role_changes.ts'
import { resolveStaffRoles } from './resolve_staff_roles.ts'
import { STAFF_ROLES_PREFIX } from './staff_roles_command.ts'
import { staffRolesRequests } from './staff_roles_requests.ts'
import { StaffMenuExpiredError } from './staff_menu_expired_error.ts'

/**
 * Menu de `/staff roles` (`staff-roles:<jeton>`). L'ancien customId `roles`, sans jeton, est
 * routé ici aussi : il répond « menu expiré » au lieu de planter.
 */
export const staffRolesSelect = defineStringSelect({
	kind: 'string-select',
	prefix: STAFF_ROLES_PREFIX,
	aliases: ['roles'],
	permission: PermissionFlagsBits.ManageRoles,
	execute: async (interaction, args, context) => {
		const token = args[0]
		const request = token === undefined ? undefined : staffRolesRequests.get(token)
		if (token === undefined || request === undefined) {
			throw new StaffMenuExpiredError('Ce menu a expiré, relance `/staff roles` 😕')
		}
		if (request.invokerId !== interaction.user.id) {
			throw new ActionNotAllowedError("Ce menu n'est pas le tien 😕")
		}
		const roles = await resolveStaffRoles(interaction.guild, context.config.current.guild.roles)
		if (
			!interaction.values.includes(roles.modo.id) &&
			!interaction.values.includes(roles.certifie.id)
		) {
			throw new ActionNotAllowedError(
				'Tu dois sélectionner au minimum le rôle Modos ou le rôle Certifiés 😬',
			)
		}
		const member = await fetchMemberOrNull(interaction.guild, request.targetId)
		if (member === null) {
			throw new ActionNotAllowedError('Impossible de récupérer le membre 😕')
		}

		await interaction.deferUpdate()
		const changes = computeStaffRoleChanges(
			[roles.editeurs.id, roles.modo.id, roles.certifie.id],
			new Set(member.roles.cache.keys()),
			interaction.values,
		)
		const reason = `Rôles staff modifiés : ${request.reason}`
		if (changes.toRemove.length > 0) {
			await member.roles.remove([...changes.toRemove], reason)
		}
		if (changes.toAdd.length > 0) {
			await member.roles.add([...changes.toAdd], reason)
		}
		staffRolesRequests.delete(token)

		const logsChannel = resolveSendableChannel(
			interaction.guild,
			context.config.current.guild.channels.LOGS_ROLES_CHANNEL_ID,
		)
		await logsChannel?.send({
			embeds: [
				buildStaffRolesLogEmbed(
					interaction.user,
					member.displayName,
					[...new Set(interaction.values)],
					request.reason,
				),
			],
		})
		await interaction.editReply({
			content: 'Les rôles ont bien été mis à jour 👌',
			components: [],
		})
	},
})
