import { ChannelType, ThreadAutoArchiveDuration, userMention } from 'discord.js'
import type { Guild, GuildMember, ThreadChannel } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { MissingConfigurationError } from '../../../shared/missing_configuration_error.ts'
import { formatMinutesDuration } from './format_minutes_duration.ts'

type MediationThreadInput = {
	readonly context: AppContext
	readonly guild: Guild
	readonly member: GuildMember
	readonly moderator: GuildMember
	readonly reason: string
	readonly minutes: number
}

/** Vérifie dès le début de la commande que le salon de médiation est configuré et utilisable. */
export function assertMediationChannelAvailable(context: AppContext, guild: Guild): void {
	const channelId = context.config.current.guild.channels.MEDIATION_CHANNEL_ID
	const channel = channelId === null ? undefined : guild.channels.cache.get(channelId)
	if (channel?.type !== ChannelType.GuildText) {
		throw new MissingConfigurationError(
			"Le salon de médiation n'est pas configuré ou n'est pas un salon textuel 😕",
		)
	}
}

/**
 * Crée un fil privé de médiation, y ajoute le membre muet et le modérateur, puis publie un
 * message d'ouverture (raison et durée) pour qu'il soit immédiatement utilisable.
 */
export async function createMediationThread(
	input: Readonly<MediationThreadInput>,
): Promise<ThreadChannel> {
	const { context, guild, member, moderator } = input
	const channelId = context.config.current.guild.channels.MEDIATION_CHANNEL_ID
	const channel = channelId === null ? undefined : guild.channels.cache.get(channelId)
	if (channel?.type !== ChannelType.GuildText) {
		throw new MissingConfigurationError("Le salon de médiation n'est pas disponible.")
	}
	const thread = await channel.threads.create({
		name: `Mute — ${member.user.tag}`.slice(0, 100),
		autoArchiveDuration: ThreadAutoArchiveDuration.OneDay,
		type: ChannelType.PrivateThread,
		invitable: false,
		reason: `Mute de ${member.user.tag} par ${moderator.user.tag}`,
	})
	await thread.members.add(member.id)
	await thread.members.add(moderator.id)
	await thread.send({
		content: `${userMention(member.id)} ${userMention(moderator.id)}\nTu as été rendu muet. Ce fil permet d'en discuter avec la modération.\n\n**Raison :** ${input.reason}\n**Durée :** ${formatMinutesDuration(input.minutes)}`,
		allowedMentions: { users: [member.id, moderator.id] },
	})
	return thread
}
