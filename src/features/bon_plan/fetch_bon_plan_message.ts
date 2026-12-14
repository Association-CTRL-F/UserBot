import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Guild, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'
import { BonPlanInputError } from './bon_plan_input_error.ts'
import { parseBonPlanMessageId } from './parse_bon_plan_message_id.ts'

/** Récupère un message du salon des bons plans à partir de l'identifiant saisi. */
export async function fetchBonPlanMessage(
	guild: Guild,
	context: AppContext,
	rawId: string,
): Promise<Message<true>> {
	const channelId = context.config.current.guild.channels.BP_CHANNEL_ID
	const channel = channelId === null ? undefined : guild.channels.cache.get(channelId)
	if (channel?.isTextBased() !== true) {
		throw new MissingConfigurationError('Impossible de trouver le salon des bons plans 😕')
	}
	const messageId = parseBonPlanMessageId(rawId)
	if (messageId === null) {
		throw new BonPlanInputError("Tu ne m'as pas donné un ID valide 😕")
	}
	try {
		return await channel.messages.fetch(messageId)
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMessage) {
			throw new BonPlanInputError(
				`Je n'ai pas trouvé ce message dans le salon <#${channel.id}> 😕`,
			)
		}
		throw error
	}
}
