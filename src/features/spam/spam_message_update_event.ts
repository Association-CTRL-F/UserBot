import type { Message, PartialMessage } from 'discord.js'
import { defineEvent } from '../../app/events/define_event.ts'
import { isSpamRelevantEdit } from './is_spam_relevant_edit.ts'
import type { SpamRelevantContent } from './is_spam_relevant_edit.ts'
import { spamInspector } from './spam_inspector.ts'

function relevantContent(message: Message | PartialMessage): SpamRelevantContent | null {
	if (message.partial) {
		return null
	}
	return { content: message.content, attachmentIds: [...message.attachments.keys()] }
}

/**
 * Anti-spam des messages modifiés : un spammeur peut poster des messages anodins puis les
 * modifier en arnaque. La version modifiée remplace l'ancienne dans l'historique du membre.
 */
export const spamMessageUpdateEvent = defineEvent({
	event: 'messageUpdate',
	execute: async (context, oldMessage, newMessage) => {
		if (newMessage.author.bot || newMessage.system || newMessage.webhookId !== null) {
			return
		}
		if (!newMessage.inGuild() || newMessage.guildId !== context.config.current.guild.GUILD_ID) {
			return
		}
		const after = relevantContent(newMessage)
		if (
			after === null ||
			!isSpamRelevantEdit(relevantContent(oldMessage), after, newMessage.editedTimestamp)
		) {
			return
		}
		await spamInspector.inspect(newMessage, context, newMessage.editedTimestamp ?? Date.now())
	},
})
