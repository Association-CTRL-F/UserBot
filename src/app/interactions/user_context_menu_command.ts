import { ApplicationCommandType, InteractionContextType } from 'discord.js'
import type { ContextMenuCommandBuilder, UserContextMenuCommandInteraction } from 'discord.js'
import type { AppContext } from '../app_context.ts'

export type UserContextMenuCommand = {
	readonly kind: 'user-context'
	readonly data: ContextMenuCommandBuilder
	readonly permission: bigint | null
	readonly execute: (
		interaction: UserContextMenuCommandInteraction<'cached'>,
		context: AppContext,
	) => Promise<void>
}

export function defineUserContextMenu(
	definition: Readonly<UserContextMenuCommand>,
): UserContextMenuCommand {
	definition.data.setType(ApplicationCommandType.User).setContexts(InteractionContextType.Guild)
	if (definition.permission !== null) {
		definition.data.setDefaultMemberPermissions(definition.permission)
	}
	return definition
}
