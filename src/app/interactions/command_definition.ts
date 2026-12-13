import type { MessageContextMenuCommand } from './message_context_menu_command.ts'
import type { SlashCommand } from './slash_command.ts'
import type { UserContextMenuCommand } from './user_context_menu_command.ts'

export type CommandDefinition = SlashCommand | UserContextMenuCommand | MessageContextMenuCommand
