import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { createNoMicChannel } from './create_no_mic_channel.ts'
import { NoMicCreationError } from './no_mic_creation_error.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

export const nomicCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('nomic')
		.setDescription(
			'Crée un salon textuel nomic si tu es connecté dans un salon vocal personnalisé',
		),
	permission: null,
	execute: async (interaction, context) => {
		await runDeferredCommand(interaction, { ephemeral: true }, async () => {
			const voiceChannel = interaction.member.voice.channel
			if (voiceChannel === null) {
				throw new ActionNotAllowedError(
					'Tu dois être dans un salon vocal pour utiliser cette commande 😕',
				)
			}
			const repository = new TemporaryVoiceChannelRepository(context.db.userbot)
			const record = await repository.findByChannelId(interaction.guildId, voiceChannel.id)
			if (record === null) {
				throw new ActionNotAllowedError(
					'Tu dois être dans un salon vocal personnalisé pour utiliser cette commande 😕',
				)
			}
			const existing =
				record.pairedTextChannelId === null
					? undefined
					: interaction.guild.channels.cache.get(record.pairedTextChannelId)
			if (existing !== undefined) {
				throw new ActionNotAllowedError(
					`Il y a déjà un salon no-mic : ${existing.toString()} 😕`,
				)
			}

			let noMic
			try {
				noMic = await createNoMicChannel(voiceChannel, interaction.member)
			} catch (error) {
				context.logger.error({ error }, 'Création du salon no-mic impossible')
				throw new NoMicCreationError(
					'Une erreur est survenue lors de la création du salon no-mic 😕',
				)
			}
			// Un salon No-mic périmé (supprimé pendant que le bot était arrêté) est remplacé.
			const claimed = await repository.setPairedTextChannel(
				interaction.guildId,
				voiceChannel.id,
				record.pairedTextChannelId,
				noMic.id,
			)
			if (!claimed) {
				await noMic.delete().catch(() => null)
				throw new ActionNotAllowedError(
					'Un salon no-mic vient d’être créé pour ce vocal, ou le vocal a disparu 😕',
				)
			}
			await interaction.editReply({
				content: `Ton salon a bien été créé : ${noMic.toString()} 👌`,
			})
		})
	},
})
