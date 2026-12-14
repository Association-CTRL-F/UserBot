import { ChannelType, PermissionFlagsBits } from 'discord.js'
import type { GuildBasedChannel, GuildMember, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { deleteMessageAsBot } from '../../shared/delete_message_as_bot.ts'
import type { MessageStep } from '../messages/message_step.ts'
import { buildQuoteEmbed } from './build_quote_embed.ts'
import { parseMessageLinks } from './parse_message_links.ts'
import type { MessageLink } from './parse_message_links.ts'

function isNsfw(channel: GuildBasedChannel): boolean {
	return 'nsfw' in channel && channel.nsfw
}

/** Récupère le message lié, seulement si l'auteur de la citation a le droit de le lire. */
async function fetchQuotableMessage(
	link: Readonly<MessageLink>,
	citing: Message<true>,
	member: GuildMember,
): Promise<Message | null> {
	// Les fils (archivés notamment) ne sont pas toujours en cache.
	const channel =
		citing.guild.channels.cache.get(link.channelId) ??
		(await citing.guild.channels.fetch(link.channelId).catch(() => null))
	if (!channel?.isTextBased()) {
		return null
	}
	const permissions = channel.permissionsFor(member)
	if (
		!permissions.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])
	) {
		return null
	}
	// Un fil privé hérite des permissions de son salon parent : il faut en plus en être membre.
	if (
		channel.type === ChannelType.PrivateThread &&
		!permissions.has(PermissionFlagsBits.ManageThreads) &&
		(await channel.members.fetch(member.id).catch(() => null)) === null
	) {
		return null
	}
	// Un contenu réservé aux adultes ne sort pas de son salon.
	if (isNsfw(channel) && !isNsfw(citing.channel)) {
		return null
	}
	const quoted = await channel.messages.fetch(link.messageId).catch(() => null)
	if (quoted === null || (quoted.content === '' && quoted.attachments.size === 0)) {
		return null
	}
	return quoted
}

async function sendQuote(
	quoted: Message,
	message: Message<true>,
	context: AppContext,
): Promise<boolean> {
	try {
		const embed = buildQuoteEmbed(quoted, message, context.config.current.timezone)
		await message.channel.send({ embeds: [embed] })
		return true
	} catch (error) {
		context.logger.debug({ error, messageId: quoted.id }, "Envoi d'une citation impossible")
		return false
	}
}

/** Cite les messages du serveur liés dans un message, si son auteur peut les lire. */
export const quotesMessageStep: MessageStep = {
	name: 'quotes',
	run: async (message, context) => {
		const member = message.member
		if (member === null) {
			return 'continue'
		}
		const { links, onlyLinks, hasIgnoredLinks } = parseMessageLinks(
			message.content,
			message.guildId,
		)
		if (links.length === 0) {
			return 'continue'
		}
		const fetched = await Promise.all(
			links.map((link) => fetchQuotableMessage(link, message, member)),
		)
		let sentCount = 0
		// Séquentiel : les citations arrivent dans l'ordre des liens.
		for (const quoted of fetched) {
			if (quoted !== null && (await sendQuote(quoted, message, context))) {
				sentCount += 1
			}
		}
		const isConsumed =
			onlyLinks &&
			!hasIgnoredLinks &&
			sentCount === links.length &&
			message.reference === null
		if (!isConsumed) {
			return 'continue'
		}
		await deleteMessageAsBot(message, context.caches)
		return 'stop'
	},
}
