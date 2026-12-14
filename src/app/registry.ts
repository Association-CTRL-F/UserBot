import { banCommand } from '../features/moderation/bans/ban_command.ts'
import { unbanCommand } from '../features/moderation/bans/unban_command.ts'
import { banScamCommand } from '../features/moderation/bans/ban_scam_command.ts'
import { warnsCommand } from '../features/moderation/warns/warns_command.ts'
import { warnCommand } from '../features/moderation/warns/warn_command.ts'
import { muteCommand } from '../features/moderation/mutes/mute_command.ts'
import { unmuteCommand } from '../features/moderation/mutes/unmute_command.ts'
import { whoisCommand } from '../features/moderation/whois/whois_command.ts'
import { slowmodeCommand } from '../features/channel_moderation/slowmode_command.ts'
import { cleanCommand } from '../features/channel_moderation/clean_command.ts'
import { horsSujetCommand } from '../features/off_topic/hors_sujet_command.ts'
import { stopSpamCommand } from '../features/off_topic/stop_spam_command.ts'
import { signalerCommand } from '../features/reports/signaler_command.ts'
import { staffCommand } from '../features/staff/staff_roles_command.ts'
import { giveMemberRoleCommand } from '../features/staff/give_member_role_command.ts'
import { staffRolesSelect } from '../features/staff/staff_roles_select.ts'
import { doctorCommand } from '../features/setup/doctor_command.ts'
import { messageReactionAddEvent } from '../features/messages/message_reaction_add_event.ts'
import { spamActionButton } from '../features/spam/spam_action_button.ts'
import { messageCreateEvent } from '../features/messages/message_create_event.ts'
import { pingCommand } from '../features/info/ping_command.ts'
import { clientErrorEvent } from './events/client_error_event.ts'
import { clientReadyEvent } from './events/client_ready_event.ts'
import type { EventHandler } from './events/event_handler.ts'
import { interactionCreateEvent } from './events/interaction_create_event.ts'
import { shardErrorEvent } from './events/shard_error_event.ts'
import type { CommandDefinition } from './interactions/command_definition.ts'
import type { ComponentHandler } from './interactions/component_handler.ts'

export type Registry = {
	readonly commands: readonly CommandDefinition[]
	readonly components: readonly ComponentHandler[]
	readonly events: readonly EventHandler[]
}

/** Liste explicite de tous les handlers : aucun scan de dossier. */
export const registry: Registry = {
	commands: [
		pingCommand,
		doctorCommand,
		banCommand,
		unbanCommand,
		banScamCommand,
		warnsCommand,
		warnCommand,
		muteCommand,
		unmuteCommand,
		whoisCommand,
		slowmodeCommand,
		cleanCommand,
		horsSujetCommand,
		stopSpamCommand,
		signalerCommand,
		staffCommand,
		giveMemberRoleCommand,
	],
	components: [spamActionButton, staffRolesSelect],
	events: [
		clientReadyEvent,
		interactionCreateEvent,
		clientErrorEvent,
		shardErrorEvent,
		messageCreateEvent,
		messageReactionAddEvent,
	],
}
