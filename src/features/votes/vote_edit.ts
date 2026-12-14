import { DiscordAPIError, MessageFlags, PermissionFlagsBits, RESTJSONErrorCodes } from 'discord.js'
import type { ChatInputCommandInteraction, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { buildVoteEmbed } from './build_vote_embed.ts'
import { canEditVote } from './can_edit_vote.ts'
import { isVoteMessage } from './is_vote_message.ts'
import { VoteNotValidError } from './vote_not_valid_error.ts'

const SNOWFLAKE = /^\d{17,20}$/

async function fetchMessageOrNull(
	interaction: ChatInputCommandInteraction<'cached'>,
	messageId: string,
): Promise<Message | null> {
	try {
		return (await interaction.channel?.messages.fetch(messageId)) ?? null
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMessage) {
			return null
		}
		throw error
	}
}

export async function voteEdit(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const proposition = interaction.options.getString('proposition', true).trim()
	const messageId = interaction.options.getString('id', true).trim()
	if (!SNOWFLAKE.test(messageId)) {
		throw new VoteNotValidError("Tu ne m'as pas donné un ID valide 😕")
	}

	const message = await fetchMessageOrNull(interaction, messageId)
	if (message === null) {
		throw new VoteNotValidError("Je n'ai pas trouvé ce message dans ce salon 😕")
	}
	if (!isVoteMessage(message, interaction.client.user.id)) {
		throw new VoteNotValidError("Le message initial n'est pas un vote 😕")
	}
	if (
		!canEditVote({
			originalAuthorId: message.interactionMetadata?.user.id ?? null,
			editorId: interaction.user.id,
			editorCanManageMessages: interaction.memberPermissions.has(
				PermissionFlagsBits.ManageMessages,
			),
		})
	) {
		throw new ActionNotAllowedError("Tu n'as pas initié ce vote 😕")
	}

	await message.edit({
		embeds: [
			buildVoteEmbed({
				proposition,
				user: interaction.user,
				member: interaction.member,
				description: message.embeds[0]?.description ?? null,
				timezone: context.config.current.timezone,
				createdAt: message.createdAt,
				editedAt: new Date(),
			}),
		],
	})
	await interaction.reply({
		content: 'Proposition de vote modifiée 👌',
		flags: MessageFlags.Ephemeral,
	})
}
