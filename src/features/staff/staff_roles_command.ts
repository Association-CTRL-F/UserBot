import { randomBytes } from 'node:crypto'
import {
	ActionRowBuilder,
	MessageFlags,
	PermissionFlagsBits,
	SlashCommandBuilder,
	StringSelectMenuBuilder,
} from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { resolveStaffRoles } from './resolve_staff_roles.ts'
import { STAFF_ROLES_REQUEST_TTL_MS, staffRolesRequests } from './staff_roles_requests.ts'

export const STAFF_ROLES_PREFIX = 'staff-roles'

export const staffCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('staff')
		.setDescription('Commandes staff')
		.addSubcommand((subcommand) =>
			subcommand
				.setName('roles')
				.setDescription('Choisir ses rôles staff')
				.addStringOption((option) =>
					option
						.setName('raison')
						.setDescription('Raison de la modification des rôles')
						.setMaxLength(500)
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.ManageRoles,
	execute: async (interaction, context) => {
		const roles = await resolveStaffRoles(interaction.guild, context.config.current.guild.roles)
		const token = randomBytes(6).toString('base64url')
		staffRolesRequests.set(
			token,
			{
				reason: interaction.options.getString('raison', true),
				invokerId: interaction.user.id,
				targetId: interaction.user.id,
			},
			STAFF_ROLES_REQUEST_TTL_MS,
		)
		const menu = new StringSelectMenuBuilder()
			.setCustomId(buildCustomId(STAFF_ROLES_PREFIX, token))
			.setPlaceholder('Sélectionnez les rôles souhaités')
			.setMinValues(1)
			.setMaxValues(3)
			.addOptions(
				[roles.editeurs, roles.modo, roles.certifie].map((role) => ({
					label: role.name,
					value: role.id,
					default: interaction.member.roles.cache.has(role.id),
				})),
			)
		await interaction.reply({
			components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)],
			flags: MessageFlags.Ephemeral,
		})
	},
})
