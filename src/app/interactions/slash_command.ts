import { InteractionContextType } from 'discord.js'
import type {
	AutocompleteInteraction,
	ChatInputCommandInteraction,
	SlashCommandBuilder,
	SlashCommandOptionsOnlyBuilder,
	SlashCommandSubcommandsOnlyBuilder,
} from 'discord.js'
import type { AppContext } from '../app_context.ts'

export type SlashCommand = {
	readonly kind: 'slash'
	readonly data:
		SlashCommandBuilder | SlashCommandSubcommandsOnlyBuilder | SlashCommandOptionsOnlyBuilder
	/** `null` : tout le monde ; sinon commande « privilégiée » (permission requise et audit). */
	readonly permission: bigint | null
	readonly execute: (
		interaction: ChatInputCommandInteraction<'cached'>,
		context: AppContext,
	) => Promise<void>
	readonly autocomplete?: (
		interaction: AutocompleteInteraction<'cached'>,
		context: AppContext,
	) => Promise<void>
}

export function defineSlashCommand(definition: Readonly<SlashCommand>): SlashCommand {
	definition.data.setContexts(InteractionContextType.Guild)
	if (definition.permission !== null) {
		definition.data.setDefaultMemberPermissions(definition.permission)
	}
	return definition
}
