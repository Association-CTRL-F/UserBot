import { EmbedBuilder } from 'discord.js'
import type { Guild, Message, User } from 'discord.js'
import { buildGuildNoticeEmbed } from '../../shared/build_guild_notice_embed.ts'
import { formatCodeBlockContent } from '../../shared/format_code_block_content.ts'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'
import type { OffTopicVariant } from './off_topic_variant.ts'

const LOG_COLOR = 0xc27c0e

function buildPostedMessageField(message: Message): { name: string; value: string } {
	return {
		name: 'Message posté',
		value: `\`\`\`${formatCodeBlockContent(message.content)}\`\`\``,
	}
}

/** Message privé envoyé à l'auteur du message déclaré. */
export function buildOffTopicDmEmbed(
	guild: Guild,
	message: Message,
	variant: Readonly<OffTopicVariant>,
	description: string,
): EmbedBuilder {
	return buildGuildNoticeEmbed(guild)
		.setTitle(variant.title)
		.setDescription(description)
		.addFields(buildPostedMessageField(message))
}

/** Entrée du salon de logs des messages. */
export function buildOffTopicLogEmbed(
	message: Message,
	variant: Readonly<OffTopicVariant>,
	declaredBy: User,
): EmbedBuilder {
	return new EmbedBuilder()
		.setColor(LOG_COLOR)
		.setTitle(variant.title)
		.setAuthor({
			name: formatDisplayNameAndId(message.author, message.member),
			iconURL: message.author.displayAvatarURL(),
		})
		.addFields(
			buildPostedMessageField(message),
			{ name: 'Salon', value: message.channel.toString(), inline: true },
			// Le message vient d'être supprimé : son lien ouvre encore le salon à cet endroit.
			{
				name: 'Contexte',
				value: `[Voir la conversation autour](${message.url})`,
				inline: true,
			},
		)
		.setFooter({
			iconURL: declaredBy.displayAvatarURL(),
			text: `Déclaré par ${declaredBy.tag}`,
		})
		.setTimestamp(new Date())
}
