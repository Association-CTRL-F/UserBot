import { DiscordAPIError, MessageFlags, RESTJSONErrorCodes } from 'discord.js'
import type { MessageContextMenuCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { deleteMessageAsBot } from '../../shared/delete_message_as_bot.ts'
import { fetchMemberOrNull } from '../../shared/fetch_member_or_null.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { buildOffTopicDmEmbed, buildOffTopicLogEmbed } from './build_off_topic_embeds.ts'
import { OffTopicDmBlockedError } from './off_topic_dm_blocked_error.ts'
import type { OffTopicVariant } from './off_topic_variant.ts'

/**
 * Déroulement commun de « hors_sujet » et « stop_spam » : prévenir l'auteur en message privé,
 * puis supprimer le message et le consigner. Si le message privé échoue, rien n'est supprimé.
 */
export async function runOffTopicFlow(
	interaction: MessageContextMenuCommandInteraction<'cached'>,
	variant: Readonly<OffTopicVariant>,
	context: AppContext,
): Promise<void> {
	const message = interaction.targetMessage
	if (message.author.bot) {
		throw new ActionNotAllowedError(variant.refusalForBot)
	}
	if (message.author.id === interaction.user.id) {
		throw new ActionNotAllowedError(variant.refusalForSelf)
	}
	const config = context.config.current
	const description = variant.buildDescription(config)

	await interaction.deferReply({ flags: MessageFlags.Ephemeral })

	const member = await fetchMemberOrNull(interaction.guild, message.author.id)
	if (member === null) {
		throw new ActionNotAllowedError(
			"Je n'ai pas trouvé cet utilisateur, il n'est sans doute plus présent sur le serveur 😕",
		)
	}

	try {
		await member.send({
			embeds: [buildOffTopicDmEmbed(interaction.guild, message, variant, description)],
		})
	} catch (error) {
		if (
			error instanceof DiscordAPIError &&
			error.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser
		) {
			throw new OffTopicDmBlockedError(variant.dmBlocked)
		}
		throw error
	}

	await deleteMessageAsBot(message, context.caches)
	const logsChannel = resolveSendableChannel(
		interaction.guild,
		config.guild.channels.LOGS_MESSAGES_CHANNEL_ID,
	)
	await logsChannel?.send({
		embeds: [buildOffTopicLogEmbed(message, variant, interaction.user)],
	})

	await interaction.editReply({ content: variant.success })
}
