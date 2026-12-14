import { EmbedBuilder } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import type { Reminder } from './reminder.ts'
import { ReminderDeliveryError } from './reminder_delivery_error.ts'

/** Envoie un rappel en message privé (embed) ou dans son salon ; seul son auteur peut être mentionné. */
export async function deliverReminder(
	reminder: Readonly<Reminder>,
	context: AppContext,
): Promise<void> {
	if (reminder.deliveryType === 'dm') {
		const user = await context.client.users.fetch(reminder.userId)
		await user.send({
			embeds: [
				new EmbedBuilder()
					.setColor('#C27C0E')
					.setTitle('Rappel')
					.setDescription(reminder.content),
			],
		})
		return
	}

	const channel =
		reminder.channelId === null
			? null
			: await context.client.channels.fetch(reminder.channelId).catch(() => null)
	if (channel?.isSendable() !== true) {
		throw new ReminderDeliveryError('Salon de rappel inaccessible')
	}
	await channel.send({
		content: `Rappel pour <@${reminder.userId}> : ${reminder.content}`,
		allowedMentions: { users: [reminder.userId] },
	})
}
