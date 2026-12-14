import { ButtonStyle, MessageFlags, SlashCommandBuilder } from 'discord.js'
import { Pagination } from 'pagination.djs'
import ms from 'ms'
import { ReminderRepository } from '../../repositories/reminderRepository.js'
import { convertDateForDiscord } from '../../util/util.js'

const parseDuration = (value, { allowEmpty = false } = {}) => {
	if (!value && allowEmpty) return null
	const duration = ms(value || '')
	if (!Number.isFinite(duration) || duration <= 0) return undefined
	return duration
}

const parseId = (value) => {
	const id = Number(value)
	return Number.isSafeInteger(id) && id > 0 ? id : null
}

export default {
	data: new SlashCommandBuilder()
		.setName('remind')
		.setDescription('Gère les rappels durables, y compris après un redémarrage')
		.addSubcommand((sub) => sub.setName('view').setDescription('Affiche tes rappels actifs'))
		.addSubcommand((sub) =>
			sub
				.setName('create')
				.setDescription('Crée un rappel')
				.addStringOption((option) =>
					option
						.setName('temps')
						.setDescription('Délai : 10m, 2h, 30d, 1y…')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('rappel')
						.setDescription('Texte du rappel')
						.setMaxLength(1500)
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('private')
						.setDescription('Envoyer en message privé')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('repetition')
						.setDescription(
							'Répétition facultative : 1d, 1w, 1mois non accepté ; utilise 30d',
						),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('edit')
				.setDescription('Modifie un rappel')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription('ID du rappel')
						.setMinValue(1)
						.setRequired(true),
				)
				.addStringOption((option) =>
					option.setName('temps').setDescription('Nouveau délai').setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('rappel')
						.setDescription('Nouveau texte')
						.setMaxLength(1500)
						.setRequired(true),
				)
				.addBooleanOption((option) =>
					option
						.setName('private')
						.setDescription('Envoyer en message privé')
						.setRequired(true),
				)
				.addStringOption((option) =>
					option
						.setName('repetition')
						.setDescription('Répétition facultative ; "off" pour désactiver'),
				),
		)
		.addSubcommand((sub) =>
			sub
				.setName('del')
				.setDescription('Supprime un rappel')
				.addIntegerOption((option) =>
					option
						.setName('id')
						.setDescription('ID du rappel')
						.setMinValue(1)
						.setRequired(true),
				),
		),

	interaction: async (interaction, client) => {
		const repository = new ReminderRepository(client.config.db.pools.userbot)
		const guildId = interaction.guildId || client.config.guild.GUILD_ID
		const subcommand = interaction.options.getSubcommand()

		if (subcommand === 'view') {
			const reminders = await repository.listByUser(guildId, interaction.user.id)
			if (!reminders.length)
				return interaction.reply({
					content: "Tu n'as aucun rappel actif.",
					flags: MessageFlags.Ephemeral,
				})
			const fields = reminders.map((item) => ({
				name: `Rappel #${item.id} — ${item.status}`,
				value: `${item.content}\nÉchéance : ${convertDateForDiscord(item.due_at)}${item.recurrence_seconds ? `\nRécurrent toutes les ${item.recurrence_seconds} secondes` : ''}${item.last_error ? `\nDernière erreur : ${String(item.last_error).slice(0, 200)}` : ''}`,
			}))
			const pagination = new Pagination(interaction, {
				firstEmoji: '⏮',
				prevEmoji: '◀️',
				nextEmoji: '▶️',
				lastEmoji: '⏭',
				limit: 5,
				idle: 120000,
				ephemeral: true,
				buttonStyle: ButtonStyle.Secondary,
				loop: false,
			})
			pagination
				.setTitle('Mes rappels')
				.setColor('#C27C0E')
				.setFields(fields)
				.setFooter({ text: 'Page : {pageNumber} / {totalPages}' })
				.paginateFields(true)
			return pagination.render()
		}

		if (subcommand === 'create' || subcommand === 'edit') {
			const durationMs = parseDuration(interaction.options.getString('temps', true))
			if (!durationMs)
				return interaction.reply({
					content: 'Le délai est invalide.',
					flags: MessageFlags.Ephemeral,
				})
			const recurrenceInput = interaction.options.getString('repetition')
			const recurrenceMs =
				recurrenceInput && recurrenceInput.toLowerCase() !== 'off'
					? parseDuration(recurrenceInput)
					: null
			if (recurrenceInput && recurrenceInput.toLowerCase() !== 'off' && !recurrenceMs)
				return interaction.reply({
					content: 'La répétition est invalide.',
					flags: MessageFlags.Ephemeral,
				})
			if (recurrenceMs && recurrenceMs < 60_000)
				return interaction.reply({
					content: "La répétition minimale est d'une minute.",
					flags: MessageFlags.Ephemeral,
				})
			const content = interaction.options.getString('rappel', true).trim()
			const privateDelivery = interaction.options.getBoolean('private', true)
			const dueAt = new Date(Date.now() + durationMs)
			const payload = {
				guildId,
				userId: interaction.user.id,
				channelId: interaction.channelId,
				content,
				dueAt,
				privateDelivery,
				recurrenceSeconds: recurrenceMs ? Math.round(recurrenceMs / 1000) : null,
			}

			let id
			if (subcommand === 'create') id = await repository.create(payload)
			else {
				id = parseId(interaction.options.getInteger('id', true))
				const updated = await repository.updateOwned({ ...payload, id })
				if (!updated)
					return interaction.reply({
						content: "Ce rappel n'existe pas ou ne t'appartient pas.",
						flags: MessageFlags.Ephemeral,
					})
			}
			return interaction.reply({
				content: `Rappel #${id} enregistré pour ${convertDateForDiscord(dueAt)}${recurrenceMs ? ' et configuré comme récurrent' : ''}.`,
				flags: privateDelivery ? MessageFlags.Ephemeral : undefined,
			})
		}

		if (subcommand === 'del') {
			const id = interaction.options.getInteger('id', true)
			const deleted = await repository.deleteOwned(id, guildId, interaction.user.id)
			return interaction.reply({
				content: deleted
					? 'Rappel supprimé.'
					: "Ce rappel n'existe pas ou ne t'appartient pas.",
				flags: MessageFlags.Ephemeral,
			})
		}
	},
}
