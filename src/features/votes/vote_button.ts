import { MessageFlags } from 'discord.js'
import { defineButton } from '../../app/interactions/define_button.ts'
import { KeyedSerializer } from '../../shared/keyed_serializer.ts'
import { buildVoteResultsEmbed } from './build_vote_results_embed.ts'
import { isVoteMessage } from './is_vote_message.ts'
import { resolveVoteChoice } from './resolve_vote_choice.ts'
import { VOTE_PREFIX } from './vote_prefix.ts'
import { VoteNotValidError } from './vote_not_valid_error.ts'
import { VoteRepository } from './vote_repository.ts'

/** Une chaîne de promesses par message : deux clics simultanés ne s'écrasent pas à la mise à jour de l'embed. */
const serializer = new KeyedSerializer()

/**
 * Boutons ✅ ⌛ ❌ d'un vote anonyme. Les customIds `yes`, `wait` et `no` seuls sont ceux des
 * votes publiés avant la refonte ; les nouveaux votes utilisent `vote:yes|wait|no`.
 */
export const voteButton = defineButton({
	kind: 'button',
	prefix: VOTE_PREFIX,
	aliases: ['yes', 'wait', 'no'],
	permission: null,
	execute: async (interaction, _args, context) => {
		const choice = resolveVoteChoice(interaction.customId)
		if (choice === null) {
			throw new VoteNotValidError('Choix de vote inconnu 😕')
		}
		const { message } = interaction
		if (!isVoteMessage(message, interaction.client.user.id)) {
			throw new VoteNotValidError("Ce message n'est pas un vote 😕")
		}

		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const repository = new VoteRepository(context.db.userbot)
		const recorded = await serializer.run(message.id, async () => {
			const result = await repository.record({
				guildId: interaction.guildId,
				messageId: message.id,
				userId: interaction.user.id,
				choice,
			})
			await message.edit({
				embeds: [buildVoteResultsEmbed(message.embeds[0], result.counts)],
			})
			return result
		})
		await interaction.editReply(
			recorded.previousChoice === null ? 'Vote enregistré 👌' : 'Vote ré-enregistré 👌',
		)
	},
})
