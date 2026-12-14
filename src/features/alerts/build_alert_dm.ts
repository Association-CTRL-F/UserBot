import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js'
import type { Message } from 'discord.js'
import type { Alert } from './alert_repository.ts'
import { formatAlertField } from './format_alert_field.ts'

const ALERT_COLOR = 0xc27c0e
const FIELD_MAX_LENGTH = 200

/** Message privé prévenant un membre qu'un message correspond à une ou plusieurs de ses alertes. */
export function buildAlertDm(
	message: Message<true>,
	alerts: readonly Alert[],
): { embeds: EmbedBuilder[]; components: ActionRowBuilder<ButtonBuilder>[] } {
	const embed = new EmbedBuilder()
		.setColor(ALERT_COLOR)
		.setTitle('Alerte message')
		.setDescription('Un message envoyé correspond à votre alerte.')
		.setAuthor({
			name: message.guild.name,
			iconURL: message.guild.iconURL() ?? undefined,
		})
		.addFields(
			{
				name: alerts.length > 1 ? 'Alertes définies' : 'Alerte définie',
				value: formatAlertField(
					alerts.map((alert) => alert.triggerText).join(', '),
					FIELD_MAX_LENGTH,
				),
			},
			{ name: 'Message envoyé', value: formatAlertField(message.content, FIELD_MAX_LENGTH) },
			{ name: 'Salon', value: message.channel.toString(), inline: true },
			{
				name: 'Auteur',
				value: `${message.author.toString()} (ID : ${message.author.id})`,
				inline: true,
			},
		)
	const button = new ButtonBuilder()
		.setLabel('Aller au message')
		.setStyle(ButtonStyle.Link)
		.setURL(message.url)
	return {
		embeds: [embed],
		components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
	}
}
