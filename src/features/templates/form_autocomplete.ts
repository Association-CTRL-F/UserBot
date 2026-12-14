import type { AutocompleteInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildTemplateChoices } from './build_template_choices.ts'
import { TemplateRepository } from './template_repository.ts'

/** Propose les clés de modèles (celles du serveur pour `delete`) pour les sous-commandes à clé existante. */
export async function formAutocomplete(
	interaction: AutocompleteInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const subcommand = interaction.options.getSubcommand()
	if (subcommand === 'create') {
		await interaction.respond([])
		return
	}
	const templates = await new TemplateRepository(context.db.userbot).list(interaction.guildId)
	const candidates =
		subcommand === 'delete'
			? templates.filter((template) => !template.isGlobalDefault)
			: templates
	await interaction.respond(buildTemplateChoices(candidates, interaction.options.getFocused()))
}
