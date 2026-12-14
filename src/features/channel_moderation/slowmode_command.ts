import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { ScheduledTaskRepository } from '../scheduled_tasks/scheduled_task_repository.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { formatSecondsDuration } from './format_seconds_duration.ts'
import { SlowmodeUnsupportedChannelError } from './slowmode_unsupported_channel_error.ts'

/** Maximum accepté par Discord pour le mode lent (6 heures). */
const MAX_DELAY_SECONDS = 21_600
const MIN_DURATION_SECONDS = 60
const MAX_DURATION_SECONDS = 30 * 86_400

export const slowmodeCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('slowmode')
		.setDescription('Gère le mode lent sur le salon')
		.addSubcommand((subcommand) =>
			subcommand.setName('clear').setDescription('Supprime le mode lent sur le salon'),
		)
		.addSubcommand((subcommand) =>
			subcommand
				.setName('set')
				.setDescription('Définit le mode lent sur le salon')
				.addIntegerOption((option) =>
					option
						.setName('délai')
						.setDescription(
							'Délai entre chaque message (en secondes, 6 heures maximum)',
						)
						.setMinValue(1)
						.setMaxValue(MAX_DELAY_SECONDS)
						.setRequired(true),
				)
				.addIntegerOption((option) =>
					option
						.setName('durée')
						.setDescription('Durée du mode lent (en secondes, 30 jours maximum)')
						.setMinValue(MIN_DURATION_SECONDS)
						.setMaxValue(MAX_DURATION_SECONDS),
				),
		),
	permission: PermissionFlagsBits.ManageChannels,
	execute: async (interaction, context) => {
		const channel = interaction.channel
		if (channel === null || !('setRateLimitPerUser' in channel)) {
			throw new SlowmodeUnsupportedChannelError('Ce salon ne supporte pas le mode lent 😕')
		}
		const tasks = new ScheduledTaskRepository(context.db.userbot)

		if (interaction.options.getSubcommand() === 'clear') {
			await tasks.cancel(interaction.guildId, 'slowmode_end', channel.id)
			if (channel.rateLimitPerUser === 0) {
				throw new ActionNotAllowedError("Ce salon n'est pas en mode lent 😕")
			}
			await channel.setRateLimitPerUser(0, `Mode lent désactivé par ${interaction.user.tag}`)
			await interaction.reply({ content: 'Mode lent désactivé 👌' })
			return
		}

		const delay = interaction.options.getInteger('délai', true)
		const duration = interaction.options.getInteger('durée')
		await channel.setRateLimitPerUser(delay, `Mode lent défini par ${interaction.user.tag}`)
		if (duration === null) {
			// Un mode lent précédent pouvait être temporaire : il devient indéfini.
			await tasks.cancel(interaction.guildId, 'slowmode_end', channel.id)
		} else {
			await tasks.schedule({
				guildId: interaction.guildId,
				type: 'slowmode_end',
				targetId: channel.id,
				dueAt: new Date(Date.now() + duration * 1000),
				payload: { rateLimitPerUser: delay },
			})
		}
		await interaction.reply({
			content: `Mode lent activé 👌\nDélai entre chaque message : ${formatSecondsDuration(delay)}\nDurée : ${duration === null ? 'indéfinie' : formatSecondsDuration(duration)}`,
		})
	},
})
