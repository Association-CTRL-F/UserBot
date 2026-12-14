import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { BonPlanInputError } from './bon_plan_input_error.ts'
import { fetchBonPlanMessage } from './fetch_bon_plan_message.ts'
import { isBonPlanFooter } from './is_bon_plan_footer.ts'

/** `/bp del` : supprime un bon-plan (jamais un autre message du salon). */
export async function bpDel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	await runDeferredCommand(interaction, { ephemeral: false }, async () => {
		const message = await fetchBonPlanMessage(
			interaction.guild,
			context,
			interaction.options.getString('id', true),
		)
		if (!isBonPlanFooter(message.embeds[0]?.footer?.text)) {
			throw new BonPlanInputError("Le message indiqué n'est pas un bon-plan 😕")
		}
		await message.delete()
		await interaction.editReply({ content: 'Le bon-plan a bien été supprimé 👌' })
	})
}
