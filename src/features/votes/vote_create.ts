import { ThreadAutoArchiveDuration } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildVoteButtons } from './build_vote_buttons.ts'
import { buildVoteCountsDescription } from './build_vote_counts_description.ts'
import { buildVoteEmbed } from './build_vote_embed.ts'

export async function voteCreate(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const proposition = interaction.options.getString('proposition', true).trim()
	const anonymous = interaction.options.getBoolean('anonyme', true)
	const withThread = interaction.options.getBoolean('thread', true)

	await interaction.reply({
		embeds: [
			buildVoteEmbed({
				proposition,
				user: interaction.user,
				member: interaction.member,
				description: anonymous
					? buildVoteCountsDescription({ yes: 0, wait: 0, no: 0 })
					: null,
				timezone: context.config.current.timezone,
				createdAt: new Date(),
				editedAt: null,
			}),
		],
		components: anonymous ? [buildVoteButtons()] : [],
	})
	const message = await interaction.fetchReply()

	if (withThread) {
		const thread = await message.startThread({
			name: `Vote de ${interaction.user.username}`,
			autoArchiveDuration: ThreadAutoArchiveDuration.OneDay,
			reason: proposition,
		})
		await thread.members.add(interaction.user.id).catch(() => null)
	}

	if (!anonymous) {
		await message.react('✅')
		await message.react('⌛')
		await message.react('❌')
	}
}
