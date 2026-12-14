import { ApplicationCommandType, InteractionContextType } from 'discord.js'
import type { ContextMenuCommandBuilder, MessageContextMenuCommandInteraction } from 'discord.js'
import type { AppContext } from '../app_context.ts'

export type MessageContextMenuCommand = {
	readonly kind: 'message-context'
	readonly data: ContextMenuCommandBuilder
	readonly permission: bigint | null
	readonly execute: (
		interaction: MessageContextMenuCommandInteraction<'cached'>,
		context: AppContext,
	) => Promise<void>
}

export function defineMessageContextMenu(
	definition: Readonly<MessageContextMenuCommand>,
): MessageContextMenuCommand {
	definition.data
		.setType(ApplicationCommandType.Message)
		.setContexts(InteractionContextType.Guild)
	if (definition.permission !== null) {
		definition.data.setDefaultMemberPermissions(definition.permission)
	}
	return definition
}
