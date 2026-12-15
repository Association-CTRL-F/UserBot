import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { CHANNEL_SETTING_CHOICES } from './channel_setting_choices.ts'
import { handleSetupBot } from './handle_setup_bot.ts'
import { handleSetupChannel } from './handle_setup_channel.ts'
import { handleSetupManager } from './handle_setup_manager.ts'
import { handleSetupReset } from './handle_setup_reset.ts'
import { handleSetupRole } from './handle_setup_role.ts'
import { handleSetupView } from './handle_setup_view.ts'
import { MANAGER_SETTING_CHOICES } from './manager_setting_choices.ts'
import { ROLE_SETTING_CHOICES } from './role_setting_choices.ts'
import { setupAutocomplete } from './setup_autocomplete.ts'

export const setupCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('setup')
		.setDescription('Configure le bot (valeurs en base, prioritaires sur config.json)')
		.addSubcommand((sub) =>
			sub.setName('view').setDescription('Affiche la configuration actuelle'),
		)
		.addSubcommand((sub) =>
			sub
				.setName('bot')
				.setDescription('Configure les paramètres généraux')
				.addStringOption((option) =>
					option
						.setName('presence')
						.setDescription('Texte de présence ; "off" pour désactiver'),
				)
				.addStringOption((option) =>
					option
						.setName('prefixe')
						.setDescription('Préfixe des commandes personnalisées (1 à 5 caractères)')
						.setMinLength(1)
						.setMaxLength(5),
				)
				.addStringOption((option) =>
					option
						.setName('timeout_join')
						.setDescription('Durée du rôle nouveau membre, par exemple 30m'),
				)
				.addStringOption((option) =>
					option
						.setName('fuseau')
						.setDescription('Fuseau horaire, par exemple Europe/Paris'),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('channel')
				.setDescription('Configure un salon')
				.addStringOption((option) =>
					option
						.setName('type')
						.setDescription('Paramètre')
						.addChoices(...CHANNEL_SETTING_CHOICES)
						.setRequired(true),
				)
				.addChannelOption((option) =>
					option
						.setName('salon')
						.setDescription('Salon à utiliser')
						.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
						.setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('role')
				.setDescription('Configure un rôle')
				.addStringOption((option) =>
					option
						.setName('type')
						.setDescription('Paramètre')
						.addChoices(...ROLE_SETTING_CHOICES)
						.setRequired(true),
				)
				.addRoleOption((option) =>
					option.setName('role').setDescription('Rôle à utiliser').setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('manager')
				.setDescription('Configure une liste de salons')
				.addStringOption((option) =>
					option
						.setName('type')
						.setDescription('Paramètre')
						.addChoices(...MANAGER_SETTING_CHOICES)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('salons')
						.setDescription('IDs séparés par des virgules ; "off" pour vider')
						.setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('reset')
				.setDescription('Revient à la valeur de config.json pour une clé, ou toutes')
				.addStringOption((option) =>
					option
						.setName('cle')
						.setDescription('Clé enregistrée en base, ou « tout »')
						.setAutocomplete(true)
						.setRequired(true),
				),
		),
	permission: PermissionFlagsBits.Administrator,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'view':
				return handleSetupView(interaction, context)
			case 'bot':
				return handleSetupBot(interaction, context)
			case 'channel':
				return handleSetupChannel(interaction, context)
			case 'role':
				return handleSetupRole(interaction, context)
			case 'manager':
				return handleSetupManager(interaction, context)
			case 'reset':
				return handleSetupReset(interaction, context)
			default:
				return undefined
		}
	},
	autocomplete: setupAutocomplete,
})
