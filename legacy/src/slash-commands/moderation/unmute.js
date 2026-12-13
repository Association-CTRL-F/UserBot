import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js'
import { MuteRepository } from '../../repositories/muteRepository.js'

const parseUserIds = (value) => [...new Set(value.match(/\d{17,20}/g) || [])]

export default {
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

	interaction: async (interaction, client) => {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const pool = client.config.db.pools.userbot
		const repository = new MuteRepository(pool)
		const roleId = client.config.guild.roles.MUTED_ROLE_ID
		if (!roleId) return interaction.editReply("Le rôle Muted n'est pas configuré.")
		const ids =
			interaction.options.getSubcommand() === 'member'
				? [interaction.options.getUser('membre', true).id]
				: parseUserIds(interaction.options.getString('membres', true))
		if (!ids.length || ids.length > 25)
			return interaction.editReply('Fournis entre 1 et 25 membres valides.')
		const [templateRows] = await pool.execute(
			'SELECT content FROM message_templates WHERE guild_id = ? AND template_key = ?',
			[interaction.guildId, 'unmute'],
		)
		const template = templateRows[0]?.content || ''
		const successes = []
		const failures = []
		for (const id of ids) {
			const member = await interaction.guild.members.fetch(id).catch(() => null)
			if (!member) {
				failures.push(`${id}: membre introuvable`)
				continue
			}
			try {
				if (member.roles.cache.has(roleId))
					await member.roles.remove(roleId, `Unmute par ${interaction.user.tag}`)
				await repository.revoke(interaction.guildId, id)
				if (template)
					await member
						.send({
							embeds: [
								new EmbedBuilder()
									.setColor('#C27C0E')
									.setTitle('Mute terminé')
									.setDescription(template),
							],
						})
						.catch(() => null)
				successes.push(member.user.tag)
			} catch (error) {
				failures.push(`${member.user.tag}: ${error.message}`)
			}
		}
		return interaction.editReply(
			`Mutes levés : ${successes.length}${successes.length ? `\n${successes.join('\n')}` : ''}${failures.length ? `\n\nÉchecs :\n${failures.join('\n')}` : ''}`,
		)
	},
}
