import { ActivityType, EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js'
import { saveConfig } from '../../core/config.js'

const channelChoices = [
	['Départs / arrivées', 'LEAVE_JOIN_CHANNEL_ID'],
	['Signalements', 'REPORT_CHANNEL_ID'],
	['Logs messages', 'LOGS_MESSAGES_CHANNEL_ID'],
	['Logs bannissements', 'LOGS_BANS_CHANNEL_ID'],
	['Logs rôles', 'LOGS_ROLES_CHANNEL_ID'],
	['Médiation', 'MEDIATION_CHANNEL_ID'],
	['Configuration', 'CONFIG_CHANNEL_ID'],
	['Upgrade', 'UPGRADE_CHANNEL_ID'],
	['Blabla', 'BLABLA_CHANNEL_ID'],
	['Bons plans', 'BP_CHANNEL_ID'],
].map(([name, value]) => ({ name, value }))

const roleChoices = [
	['Membres', 'MEMBER_ROLE_ID'],
	['Nouveau membre', 'JOIN_ROLE_ID'],
	['Muted', 'MUTED_ROLE_ID'],
	['Staff éditeurs', 'STAFF_EDITEURS_ROLE_ID'],
	['Modérateurs', 'MODO_ROLE_ID'],
	['Certifiés', 'CERTIF_ROLE_ID'],
].map(([name, value]) => ({ name, value }))

const managerChoices = [
	['Création de vocaux', 'VOICE_MANAGER_CHANNELS_IDS'],
	['Sans logs', 'NOLOGS_MANAGER_CHANNELS_IDS'],
	['Sans texte', 'NOTEXT_MANAGER_CHANNELS_IDS'],
	['Threads automatiques', 'THREADS_MANAGER_CHANNELS_IDS'],
].map(([name, value]) => ({ name, value }))

const toFileConfig = (client) => ({
	timezone: client.config.timezone,
	richPresenceText: client.config.bot.richPresenceText,
	guild: structuredClone(client.config.guild),
})

const save = async (client) => {
	const validated = await saveConfig(toFileConfig(client))
	client.config.timezone = validated.timezone
	client.config.bot.richPresenceText = validated.richPresenceText
	client.config.guild = validated.guild
}

export default {
	data: new SlashCommandBuilder()
		.setName('setup')
		.setDescription('Configure le bot sans écraser les autres paramètres')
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
						.setDescription('Préfixe des commandes personnalisées (1 à 5 caractères)'),
				)
				.addStringOption((option) =>
					option
						.setName('timeout_join')
						.setDescription('Durée du rôle nouveau membre, par exemple 30m'),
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
						.addChoices(...channelChoices)
						.setRequired(true),
				)
				.addChannelOption((option) =>
					option.setName('salon').setDescription('Salon à utiliser').setRequired(true),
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
						.addChoices(...roleChoices)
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
						.addChoices(...managerChoices)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('salons')
						.setDescription('IDs séparés par des virgules ; "off" pour vider')
						.setRequired(true),
				),
		),

	interaction: async (interaction, client) => {
		const subcommand = interaction.options.getSubcommand()
		if (subcommand === 'view') {
			const config = toFileConfig(client)
			const serialized = JSON.stringify(config, null, 2)
			const embed = new EmbedBuilder()
				.setTitle('Configuration du bot')
				.setColor('#C27C0E')
				.setDescription(`\`\`\`json\n${serialized.slice(0, 3900)}\n\`\`\``)
			return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral })
		}

		if (subcommand === 'bot') {
			const presence = interaction.options.getString('presence')
			const prefix = interaction.options.getString('prefixe')
			const timeoutJoin = interaction.options.getString('timeout_join')
			if (!presence && !prefix && !timeoutJoin)
				return interaction.reply({
					content: 'Aucune valeur fournie.',
					flags: MessageFlags.Ephemeral,
				})
			if (prefix && (prefix.length < 1 || prefix.length > 5))
				return interaction.reply({
					content: 'Le préfixe doit contenir entre 1 et 5 caractères.',
					flags: MessageFlags.Ephemeral,
				})
			if (presence !== null)
				client.config.bot.richPresenceText =
					presence.toLowerCase() === 'off' ? '' : presence
			if (prefix) client.config.guild.COMMANDS_PREFIX = prefix
			if (timeoutJoin) client.config.guild.TIMEOUT_JOIN = timeoutJoin
			await save(client)
			client.user.setPresence({
				activities: client.config.bot.richPresenceText
					? [{ name: client.config.bot.richPresenceText, type: ActivityType.Playing }]
					: [],
				status: 'online',
			})
		}

		if (subcommand === 'channel') {
			const key = interaction.options.getString('type', true)
			client.config.guild.channels[key] = interaction.options.getChannel('salon', true).id
			await save(client)
		}

		if (subcommand === 'role') {
			const key = interaction.options.getString('type', true)
			client.config.guild.roles[key] = interaction.options.getRole('role', true).id
			await save(client)
		}

		if (subcommand === 'manager') {
			const key = interaction.options.getString('type', true)
			const raw = interaction.options.getString('salons', true).trim()
			client.config.guild.managers[key] = raw.toLowerCase() === 'off' ? '' : raw
			await save(client)
		}

		return interaction.reply({
			content: 'Configuration enregistrée de façon atomique.',
			flags: MessageFlags.Ephemeral,
		})
	},
}
