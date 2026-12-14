import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { buildCleanLogEmbeds } from './build_clean_log_embeds.ts'
import { buildCleanSummary } from './build_clean_summary.ts'
import { formatCleanLine } from './format_clean_line.ts'

export const cleanCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('clean')
		.setDescription('Supprime un nombre de messages donnés dans le salon')
		.addIntegerOption((option) =>
			option
				.setName('nombre')
				.setDescription('Nombre de messages à supprimer (1 à 99)')
				.setMinValue(1)
				.setMaxValue(99)
				.setRequired(true),
		)
		.addBooleanOption((option) =>
			option.setName('silent').setDescription('Exécuter la commande silencieusement'),
		),
	permission: PermissionFlagsBits.ManageMessages,
	execute: async (interaction, context) => {
		const channel = interaction.channel
		if (channel === null || !('bulkDelete' in channel)) {
			throw new ActionNotAllowedError('Ce salon ne permet pas de supprimer des messages 😕')
		}
		const logsChannel = resolveSendableChannel(
			interaction.guild,
			context.config.current.guild.channels.LOGS_MESSAGES_CHANNEL_ID,
		)
		if (logsChannel === null) {
			throw new MissingConfigurationError("Il n'y a pas de salon pour log l'action 😕")
		}
		const silent = interaction.options.getBoolean('silent') ?? false

		// Réponse éphémère différée d'abord : une réponse publique ferait partie des messages nettoyés.
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })

		const fetched = await channel.messages.fetch({
			limit: interaction.options.getInteger('nombre', true),
		})
		const candidates = fetched.filter((message) => !message.pinned)
		for (const id of candidates.keys()) {
			context.caches.botDeletedMessageIds.add(id)
		}
		const deleted = await channel.bulkDelete(candidates, true)
		for (const id of candidates.keys()) {
			if (!deleted.has(id)) {
				context.caches.botDeletedMessageIds.delete(id)
			}
		}

		const summary = buildCleanSummary(deleted.size, candidates.size - deleted.size)
		if (deleted.size === 0) {
			await interaction.editReply({ content: summary })
			return
		}

		const lines = candidates
			.filter((message) => deleted.has(message.id))
			.sort((first, second) => first.createdTimestamp - second.createdTimestamp)
			.map((message) =>
				formatCleanLine({
					createdAt: message.createdTimestamp,
					authorId: message.author.id,
					content: message.content,
					attachmentNames: message.attachments.map((attachment) => attachment.name),
					embedCount: message.embeds.length,
				}),
			)
		const embeds = buildCleanLogEmbeds(lines, {
			executorTag: interaction.user.tag,
			executorAvatarUrl: interaction.member.displayAvatarURL(),
			channelName: channel.name,
		})
		for (const embed of embeds) {
			await logsChannel.send({ embeds: [embed] })
		}

		if (silent || !channel.isSendable()) {
			await interaction.editReply({ content: summary })
			return
		}
		await channel.send({ content: summary })
		await interaction.editReply({ content: 'Messages supprimés 👌' })
	},
})
