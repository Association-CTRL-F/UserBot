import type { Attributes } from '@opentelemetry/api'
import {
	BaseInteraction,
	GuildBan,
	GuildChannel,
	GuildMember,
	Message,
	MessageReaction,
	User,
	VoiceState,
} from 'discord.js'

function describeOne(value: unknown): Attributes {
	if (value instanceof Message) {
		return {
			'discord.message.id': value.id,
			'discord.channel.id': value.channelId,
			'discord.user.id': value.author.id,
		}
	}
	if (value instanceof BaseInteraction) {
		return {
			'discord.interaction.id': value.id,
			'discord.interaction.type': value.type,
			'discord.user.id': value.user.id,
			...(value.channelId === null ? {} : { 'discord.channel.id': value.channelId }),
		}
	}
	if (value instanceof MessageReaction) {
		return {
			'discord.message.id': value.message.id,
			'discord.channel.id': value.message.channelId,
			'discord.emoji': value.emoji.id ?? value.emoji.name ?? '',
		}
	}
	if (value instanceof GuildMember || value instanceof User) {
		return { 'discord.user.id': value.id }
	}
	if (value instanceof VoiceState) {
		return {
			'discord.user.id': value.id,
			...(value.channelId === null ? {} : { 'discord.channel.id': value.channelId }),
		}
	}
	if (value instanceof GuildBan) {
		return { 'discord.user.id': value.user.id }
	}
	if (value instanceof GuildChannel) {
		return { 'discord.channel.id': value.id }
	}
	return {}
}

/**
 * Identifiants Discord utiles au débogage (message, salon, membre, interaction) tirés des
 * arguments d'un évènement, pour la trace qui l'enveloppe. Le premier argument l'emporte.
 */
export function discordSpanAttributes(args: readonly unknown[]): Attributes {
	return args.reduceRight<Attributes>(
		(attributes, arg) => ({ ...attributes, ...describeOne(arg) }),
		{},
	)
}
