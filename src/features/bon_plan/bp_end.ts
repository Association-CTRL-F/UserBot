import { EmbedBuilder } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { BonPlanInputError } from './bon_plan_input_error.ts'
import { buildClosedBonPlanTitle } from './build_closed_bon_plan_title.ts'
import { fetchBonPlanMessage } from './fetch_bon_plan_message.ts'
import { isBonPlanFooter } from './is_bon_plan_footer.ts'

const CLOSED_COLOR = 0x8da1ac

/** `/bp end` : clôture un bon-plan (titre préfixé, couleur grisée, pied de page mis à jour). */
export async function bpEnd(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	await runDeferredCommand(interaction, { ephemeral: false }, async () => {
		const message = await fetchBonPlanMessage(
			interaction.guild,
			context,
			interaction.options.getString('id', true),
		)
		const source = message.embeds[0]
		if (source === undefined || !isBonPlanFooter(source.footer?.text)) {
			throw new BonPlanInputError("Le message initial n'est pas un bon-plan 😕")
		}
		const closed = EmbedBuilder.from(source)
			.setColor(CLOSED_COLOR)
			.setTitle(buildClosedBonPlanTitle(source.title))
			.setFooter({
				iconURL: interaction.user.displayAvatarURL(),
				text: `Bon-plan clôturé par ${interaction.user.tag}`,
			})
		await message.edit({ embeds: [closed] })
		await interaction.editReply({ content: 'Le bon-plan a bien été clôturé 👌' })
	})
}
