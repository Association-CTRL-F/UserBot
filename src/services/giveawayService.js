import { Collection, EmbedBuilder } from 'discord.js'
import { pluralize } from '../util/util.js'

const parseExcluded = (value) => {
	if (!value) return []
	if (Array.isArray(value)) return value.map(String)
	try {
		const parsed = JSON.parse(value)
		return Array.isArray(parsed) ? parsed.map(String) : []
	} catch {
		return String(value)
			.split(',')
			.map((id) => id.trim())
			.filter(Boolean)
	}
}

export const drawGiveaway = async ({ client, giveaway }) => {
	const guild = await client.guilds.fetch(giveaway.guild_id)
	const channel = await guild.channels.fetch(giveaway.channel_id)
	if (!channel?.isTextBased()) throw new Error('Salon du giveaway inaccessible')
	const message = await channel.messages.fetch(giveaway.message_id)
	const reaction = message.reactions.cache.get('🎉') || (await message.reactions.resolve('🎉'))
	const users = reaction ? await reaction.users.fetch() : new Collection()
	const excluded = new Set(parseExcluded(giveaway.excluded_user_ids))
	const eligible = users.filter((user) => !user.bot && !excluded.has(user.id))
	const winners = []
	while (winners.length < giveaway.winner_count && eligible.size) {
		const winner = eligible.random()
		if (!winner) break
		winners.push(winner)
		eligible.delete(winner.id)
		excluded.add(winner.id)
	}

	const embed = new EmbedBuilder()
		.setColor('#BB2528')
		.setTitle('🎁 GIVEAWAY TERMINÉ 🎁')
		.addFields(
			{ name: 'Organisateur', value: `<@${giveaway.host_user_id}>` },
			{ name: 'Prix', value: giveaway.prize },
			{
				name: pluralize('gagnant', winners.length || 0) || 'Gagnants',
				value: winners.length
					? winners.map(String).join(', ')
					: 'Aucun participant éligible',
			},
		)
		.setTimestamp()
	await message.edit({ embeds: [embed] })
	await message.reply({
		content: winners.length
			? `🎉 Félicitations ${winners.map(String).join(', ')} !`
			: 'Giveaway terminé sans participant éligible.',
	})
	return { winners, excludedUserIds: [...excluded] }
}
