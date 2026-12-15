import type { AutocompleteInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildCommandNameChoices } from './build_command_name_choices.ts'
import type { CommandNameFilter } from './build_command_name_choices.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

const FILTERS: Readonly<Record<string, CommandNameFilter>> = {
	edit: 'all',
	del: 'all',
	enable: 'inactive',
	disable: 'active',
}

/** Propose les noms de commandes existantes pour l'option `nom`. */
export async function commandsAdminAutocomplete(
	interaction: AutocompleteInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const filter = FILTERS[interaction.options.getSubcommand()]
	if (filter === undefined) {
		await interaction.respond([])
		return
	}
	const commands = await new CustomCommandRepository(context.db.userbot).listSummaries(
		interaction.guildId,
	)
	await interaction.respond(
		buildCommandNameChoices(commands, interaction.options.getFocused(), filter),
	)
}
