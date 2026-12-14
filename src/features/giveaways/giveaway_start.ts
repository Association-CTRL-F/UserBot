import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { deleteMessageAsBot } from '../../shared/delete_message_as_bot.ts'
import { buildGiveawayStartEmbed } from './build_giveaway_start_embed.ts'
import { GiveawayRepository } from './giveaway_repository.ts'
import { GiveawayUnavailableError } from './giveaway_unavailable_error.ts'
import { requireGiveaway } from './require_giveaway.ts'

export async function giveawayStart(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const repository = new GiveawayRepository(context.db.userbot)
	const giveaway = await requireGiveaway(repository, id, interaction.guildId)
	if (giveaway.status !== 'draft') {
		throw new ActionNotAllowedError('Seul un brouillon peut être lancé.')
	}
	const channel = await interaction.guild.channels.fetch(giveaway.channelId).catch(() => null)
	if (channel?.isSendable() !== true) {
		throw new GiveawayUnavailableError('Salon inaccessible.')
	}

	const startsAt = new Date()
	const endsAt = new Date(startsAt.getTime() + giveaway.durationMs)
	const message = await channel.send({ embeds: [buildGiveawayStartEmbed(giveaway, endsAt)] })
	try {
		await message.react('🎉')
		const started = await repository.start({
			id,
			guildId: interaction.guildId,
			messageId: message.id,
			startsAt,
			endsAt,
		})
		if (!started) {
			throw new ActionNotAllowedError("Le giveaway a changé d'état avant son lancement.")
		}
	} catch (error) {
		await deleteMessageAsBot(message, context.caches).catch(() => false)
		throw error
	}
	await interaction.reply({
		content: `Giveaway #${id} lancé dans <#${channel.id}>.`,
		flags: MessageFlags.Ephemeral,
	})
}
