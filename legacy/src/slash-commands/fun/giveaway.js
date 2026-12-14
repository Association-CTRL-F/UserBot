import { ChannelType, EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js'
import ms from 'ms'
import { GiveawayRepository } from '../../repositories/giveawayRepository.js'
import { convertDateForDiscord } from '../../util/util.js'
import { drawGiveaway } from '../../services/giveawayService.js'

const parseDuration = (value) => {
	const parsed = ms(value || '')
	return Number.isFinite(parsed) && parsed >= 60_000 ? parsed : null
}

const startEmbed = (giveaway, endsAt) =>
	new EmbedBuilder()
		.setColor('#BB2528')
		.setTitle('🎁 GIVEAWAY 🎁')
		.setDescription('Réagissez avec 🎉 pour participer !')
		.addFields(
			{ name: 'Organisateur', value: `<@${giveaway.host_user_id}>` },
			{ name: 'Prix', value: giveaway.prize },
			{ name: 'Nombre de gagnants', value: String(giveaway.winner_count) },
			{ name: 'Fin', value: convertDateForDiscord(endsAt, true) },
		)
		.setTimestamp(endsAt)

export default {
	data: new SlashCommandBuilder()
		.setName('giveaway')
		.setDescription('Gère les giveaways durables')
		.addSubcommand((sub) => sub.setName('view').setDescription('Liste les giveaways'))
		.addSubcommand((sub) =>
			sub
				.setName('create')
				.setDescription('Crée un brouillon')
				.addStringOption((option) =>
					option
						.setName('prix')
						.setDescription('Prix')
						.setMaxLength(255)
						.setRequired(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('gagnants')
						.setDescription('Nombre de gagnants')
						.setMinValue(1)
						.setMaxValue(25)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('durée')
						.setDescription('Durée : 30m, 2h, 30d…')
						.setRequired(true),
				)
				.addChannelOption((option) =>
					option
						.setName('salon')
						.setDescription('Salon du giveaway')
						.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
						.setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('edit')
				.setDescription('Modifie un brouillon')
				.addIntegerOption((option) =>
					option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('prix')
						.setDescription('Prix')
						.setMaxLength(255)
						.setRequired(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('gagnants')
						.setDescription('Nombre de gagnants')
						.setMinValue(1)
						.setMaxValue(25)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option.setName('durée').setDescription('Durée').setRequired(true),
				)
				.addChannelOption((option) =>
					option
						.setName('salon')
						.setDescription('Salon')
						.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
						.setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('del')
				.setDescription('Supprime un brouillon')
				.addIntegerOption((option) =>
					option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('start')
				.setDescription('Lance un giveaway')
				.addIntegerOption((option) =>
					option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('end')
				.setDescription('Termine immédiatement un giveaway')
				.addIntegerOption((option) =>
					option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('cancel')
				.setDescription('Annule un giveaway')
				.addIntegerOption((option) =>
					option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('reroll')
				.setDescription('Effectue un nouveau tirage sans reprendre les gagnants précédents')
				.addIntegerOption((option) =>
					option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
				),
		),

	interaction: async (interaction, client) => {
		const repository = new GiveawayRepository(client.config.db.pools.userbot)
		const subcommand = interaction.options.getSubcommand()
		const guildId = interaction.guildId

		if (subcommand === 'view') {
			const giveaways = await repository.list(guildId)
			if (!giveaways.length)
				return interaction.reply({
					content: 'Aucun giveaway enregistré.',
					flags: MessageFlags.Ephemeral,
				})
			const lines = giveaways
				.slice(0, 30)
				.map(
					(item) =>
						`**#${item.id}** — ${item.status} — ${item.prize}${item.ends_at ? ` — fin ${convertDateForDiscord(item.ends_at, true)}` : ''}`,
				)
			return interaction.reply({
				embeds: [
					new EmbedBuilder()
						.setTitle('Giveaways')
						.setDescription(lines.join('\n'))
						.setColor('#BB2528'),
				],
				flags: MessageFlags.Ephemeral,
			})
		}

		if (subcommand === 'create' || subcommand === 'edit') {
			const durationMs = parseDuration(interaction.options.getString('durée', true))
			if (!durationMs)
				return interaction.reply({
					content: "La durée minimale est d'une minute.",
					flags: MessageFlags.Ephemeral,
				})
			const payload = {
				guildId,
				prize: interaction.options.getString('prix', true).trim(),
				winnerCount: interaction.options.getInteger('gagnants', true),
				channelId: interaction.options.getChannel('salon', true).id,
				durationMs,
				hostUserId: interaction.user.id,
			}
			if (subcommand === 'create') {
				const id = await repository.createDraft(payload)
				return interaction.reply({
					content: `Giveaway #${id} créé comme brouillon. Lance-le avec \`/giveaway start\`.`,
					flags: MessageFlags.Ephemeral,
				})
			}
			const id = interaction.options.getInteger('id', true)
			const updated = await repository.updateDraft({ ...payload, id })
			return interaction.reply({
				content: updated
					? `Giveaway #${id} modifié.`
					: "Ce giveaway n'existe pas ou n'est plus un brouillon.",
				flags: MessageFlags.Ephemeral,
			})
		}

		const id = interaction.options.getInteger('id', true)
		const giveaway = await repository.get(id, guildId)
		if (!giveaway)
			return interaction.reply({
				content: 'Giveaway introuvable.',
				flags: MessageFlags.Ephemeral,
			})

		if (subcommand === 'del') {
			const deleted = await repository.deleteDraft(id, guildId)
			return interaction.reply({
				content: deleted ? 'Brouillon supprimé.' : 'Seul un brouillon peut être supprimé.',
				flags: MessageFlags.Ephemeral,
			})
		}

		if (subcommand === 'cancel') {
			const cancelled = await repository.cancel(id, guildId)
			return interaction.reply({
				content: cancelled ? 'Giveaway annulé.' : 'Ce giveaway ne peut pas être annulé.',
				flags: MessageFlags.Ephemeral,
			})
		}

		if (subcommand === 'start') {
			if (giveaway.status !== 'draft')
				return interaction.reply({
					content: 'Seul un brouillon peut être lancé.',
					flags: MessageFlags.Ephemeral,
				})
			const channel = await interaction.guild.channels.fetch(giveaway.channel_id)
			if (!channel?.isTextBased())
				return interaction.reply({
					content: 'Salon inaccessible.',
					flags: MessageFlags.Ephemeral,
				})
			const startsAt = new Date()
			const endsAt = new Date(startsAt.getTime() + Number(giveaway.duration_ms))
			const message = await channel.send({ embeds: [startEmbed(giveaway, endsAt)] })
			await message.react('🎉')
			const started = await repository.start({
				id,
				guildId,
				messageId: message.id,
				startsAt,
				endsAt,
			})
			if (!started) await message.delete().catch(() => null)
			return interaction.reply({
				content: started
					? `Giveaway #${id} lancé dans ${channel}.`
					: "Le giveaway a changé d'état avant son lancement.",
				flags: MessageFlags.Ephemeral,
			})
		}

		if (subcommand === 'end') {
			if (giveaway.status !== 'running')
				return interaction.reply({
					content: "Ce giveaway n'est pas en cours.",
					flags: MessageFlags.Ephemeral,
				})
			await client.config.db.pools.userbot.execute(
				`UPDATE giveaways SET ends_at = UTC_TIMESTAMP(3) WHERE id = ? AND status = 'running'`,
				[id],
			)
			await client.workers.get('durableScheduler')?.tick()
			return interaction.reply({
				content: 'Fin du giveaway déclenchée.',
				flags: MessageFlags.Ephemeral,
			})
		}

		if (subcommand === 'reroll') {
			if (!['ended', 'failed'].includes(giveaway.status))
				return interaction.reply({
					content: 'Le giveaway doit être terminé ou en erreur avant un reroll.',
					flags: MessageFlags.Ephemeral,
				})
			const result = await drawGiveaway({ client, giveaway })
			await repository.finish(id, result.winners, result.excludedUserIds)
			return interaction.reply({
				content: result.winners.length
					? `Nouveau tirage : ${result.winners.map(String).join(', ')}`
					: 'Aucun nouveau participant éligible.',
				flags: MessageFlags.Ephemeral,
			})
		}
	},
}
