import type { AutocompleteInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildOverrideChoices } from './build_override_choices.ts'

/** Propose les clés enregistrées en base pour `/setup reset`. */
export async function setupAutocomplete(
	interaction: AutocompleteInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	if (interaction.options.getSubcommand() !== 'reset') {
		await interaction.respond([])
		return
	}
	await interaction.respond(
		buildOverrideChoices(context.config.overrides, interaction.options.getFocused()),
	)
}
