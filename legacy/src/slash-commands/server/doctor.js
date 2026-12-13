import { EmbedBuilder, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'

const status = (ok) => (ok ? '✅' : '❌')

export default {
	data: new SlashCommandBuilder()
		.setName('doctor')
		.setDescription('Vérifie la configuration et la santé du bot'),
	interaction: async (interaction, client) => {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const checks = []
		let database = false
		let schemaVersion = 0
		try {
			await client.config.db.pools.userbot.query('SELECT 1')
			const [rows] = await client.config.db.pools.userbot.query(
				'SELECT MAX(version) AS version FROM schema_migrations',
			)
			database = true
			schemaVersion = Number(rows[0]?.version || 0)
		} catch {}
		checks.push(`${status(database)} Base de données`)
		checks.push(`${status(schemaVersion >= 2)} Schéma SQL v${schemaVersion}`)
		checks.push(`${status(client.isReady())} Connexion Discord`)
		checks.push(
			`${status([...client.workers.values()].every((worker) => worker.isRunning !== false))} Workers durables`,
		)

		for (const [key, id] of Object.entries(client.config.guild.channels)) {
			if (!id) {
				checks.push(`⚪ Salon ${key} non configuré`)
				continue
			}
			const channel = await interaction.guild.channels.fetch(id).catch(() => null)
			checks.push(`${status(Boolean(channel))} Salon ${key}`)
		}
		for (const [key, id] of Object.entries(client.config.guild.roles)) {
			if (!id) {
				checks.push(`⚪ Rôle ${key} non configuré`)
				continue
			}
			const role = await interaction.guild.roles.fetch(id).catch(() => null)
			checks.push(`${status(Boolean(role))} Rôle ${key}`)
		}

		const me = interaction.guild.members.me
		const required = [
			PermissionFlagsBits.ViewChannel,
			PermissionFlagsBits.SendMessages,
			PermissionFlagsBits.ManageMessages,
			PermissionFlagsBits.ManageRoles,
			PermissionFlagsBits.BanMembers,
			PermissionFlagsBits.ModerateMembers,
		]
		checks.push(
			`${status(required.every((permission) => me?.permissions.has(permission)))} Permissions essentielles du bot`,
		)

		const embed = new EmbedBuilder()
			.setTitle('Diagnostic UserBot')
			.setColor(checks.some((line) => line.startsWith('❌')) ? '#BB2528' : '#57C92A')
			.setDescription(checks.join('\n').slice(0, 4096))
			.setFooter({ text: `Version ${client.config.bot.version}` })
			.setTimestamp()
		return interaction.editReply({ embeds: [embed] })
	},
}
