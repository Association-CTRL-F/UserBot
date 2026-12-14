import { ChannelType, EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js'
import { MuteRepository } from '../../repositories/muteRepository.js'
import { ensureTargetHierarchy } from '../../core/permissions.js'
import { convertMinutesToString } from '../../util/util.js'

const fetchTemplate = async (pool, guildId, key) => {
	const [rows] = await pool.execute(
		'SELECT content FROM message_templates WHERE guild_id = ? AND template_key = ?',
		[guildId, key],
	)
	return rows[0]?.content || ''
}

const parseUserIds = (value) => [...new Set(value.match(/\d{17,20}/g) || [])]

export default {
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

	interaction: async (interaction, client) => {
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const pool = client.config.db.pools.userbot
		const mutes = new MuteRepository(pool)
		const roleId = client.config.guild.roles.MUTED_ROLE_ID
		if (!roleId) return interaction.editReply("Le rôle Muted n'est pas configuré.")
		const reason = interaction.options.getString('raison', true).trim()
		const minutes = interaction.options.getInteger('durée', true)
		const endsAt = new Date(Date.now() + minutes * 60_000)
		const ids =
			interaction.options.getSubcommand() === 'member'
				? [interaction.options.getUser('membre', true).id]
				: parseUserIds(interaction.options.getString('membres', true))
		if (!ids.length || ids.length > 25)
			return interaction.editReply('Fournis entre 1 et 25 membres valides.')
		const muteMessage = await fetchTemplate(pool, interaction.guildId, 'mute')
		const successes = []
		const failures = []

		for (const id of ids) {
			const member = await interaction.guild.members.fetch(id).catch(() => null)
			if (!member || member.user.bot) {
				failures.push(`${id}: membre introuvable ou bot`)
				continue
			}
			const hierarchy = ensureTargetHierarchy({ interaction, targetMember: member })
			if (!hierarchy.allowed || !member.manageable) {
				failures.push(
					`${member.user.tag}: ${hierarchy.reason || 'hiérarchie insuffisante'}`,
				)
				continue
			}
			try {
				await member.roles.add(roleId, `${interaction.user.tag}: ${reason}`)
				await mutes.upsert({
					guildId: interaction.guildId,
					userId: member.id,
					moderatorUserId: interaction.user.id,
					reason,
					startsAt: new Date(),
					endsAt,
				})
				if (muteMessage)
					await member
						.send({
							embeds: [
								new EmbedBuilder()
									.setColor('#C27C0E')
									.setTitle('Mute')
									.setDescription(muteMessage)
									.addFields(
										{ name: 'Raison', value: reason },
										{ name: 'Durée', value: convertMinutesToString(minutes) },
									),
							],
						})
						.catch(() => null)
				successes.push(member.user.tag)
			} catch (error) {
				failures.push(`${member.user.tag}: ${error.message}`)
			}
		}

		if (
			interaction.options.getSubcommand() === 'member' &&
			interaction.options.getBoolean('thread') &&
			successes.length
		) {
			const channel = interaction.guild.channels.cache.get(
				client.config.guild.channels.MEDIATION_CHANNEL_ID,
			)
			if (channel?.isTextBased())
				await channel.threads
					.create({
						name: `Mute — ${successes[0].slice(0, 70)}`,
						autoArchiveDuration: 1440,
						type: ChannelType.PrivateThread,
						invitable: false,
					})
					.catch(() => null)
		}
		return interaction.editReply(
			`Mutes appliqués : ${successes.length}${successes.length ? `\n${successes.join('\n')}` : ''}${failures.length ? `\n\nÉchecs :\n${failures.join('\n')}` : ''}`,
		)
	},
}
