import { guildBanAddEvent } from '../features/logs/guild_ban_add_event.ts'
import { guildBanRemoveEvent } from '../features/logs/guild_ban_remove_event.ts'
import { messageDeleteEvent } from '../features/logs/message_delete_event.ts'
import { memberJoinEvent } from '../features/onboarding/member_join_event.ts'
import { memberLeaveEvent } from '../features/onboarding/member_leave_event.ts'
import { memberUpdateEvent } from '../features/onboarding/member_update_event.ts'
import { joinRoleStartupEvent } from '../features/onboarding/join_role_startup_event.ts'
import { remindCommand } from '../features/reminders/remind_command.ts'
import { giveawayCommand } from '../features/giveaways/giveaway_command.ts'
import { voteCommand } from '../features/votes/vote_command.ts'
import { commandsAdminCommand } from '../features/custom_commands/commands_admin_command.ts'
import { commandsCommand } from '../features/custom_commands/commands_command.ts'
import { statsCommand } from '../features/custom_commands/stats_command.ts'
import { formCommand } from '../features/templates/form_command.ts'
import { configCommand } from '../features/forms/config_command.ts'
import { upgradeCommand } from '../features/forms/upgrade_command.ts'
import { configContextMenu } from '../features/forms/config_context_menu.ts'
import { upgradeContextMenu } from '../features/forms/upgrade_context_menu.ts'
import { alertmeCommand } from '../features/alerts/alertme_command.ts'
import { userdiagCommand } from '../features/custom_commands/userdiag_command.ts'
import { bpCommand } from '../features/bon_plan/bp_command.ts'
import { affiliateCommand } from '../features/affiliate/affiliate_command.ts'
import { nomicCommand } from '../features/voice/nomic_command.ts'
import { cfCommand } from '../features/fun/cf_command.ts'
import { deCommand } from '../features/fun/de_command.ts'
import { shifumiCommand } from '../features/fun/shifumi_command.ts'
import { infosCommand } from '../features/info/infos_command.ts'
import { calcCommand } from '../features/info/calc_command.ts'
import { bvnCommand } from '../features/welcome/bvn_command.ts'
import { faqCommand } from '../features/welcome/faq_command.ts'
import { rulesCommand } from '../features/welcome/rules_command.ts'
import { voteButton } from '../features/votes/vote_button.ts'
import { commandCreateModal } from '../features/custom_commands/command_create_modal.ts'
import { commandEditModal } from '../features/custom_commands/command_edit_modal.ts'
import { templateEditModal } from '../features/templates/template_edit_modal.ts'
import { bpModal } from '../features/bon_plan/bp_modal.ts'
import { affiliateMultiModal } from '../features/affiliate/affiliate_multi_modal.ts'
import { voiceStateUpdateEvent } from '../features/voice/voice_state_update_event.ts'
import { channelDeleteEvent } from '../features/voice/channel_delete_event.ts'
import { channelUpdateEvent } from '../features/voice/channel_update_event.ts'
import { voiceChannelsStartupEvent } from '../features/voice/voice_channels_startup_event.ts'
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
import { setupCommand } from '../features/setup/setup_command.ts'
import { messageReactionAddEvent } from '../features/messages/message_reaction_add_event.ts'
import { spamActionButton } from '../features/spam/spam_action_button.ts'
import { messageCreateEvent } from '../features/messages/message_create_event.ts'
import { spamMessageUpdateEvent } from '../features/spam/spam_message_update_event.ts'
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
		setupCommand,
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
		remindCommand,
		giveawayCommand,
		voteCommand,
		commandsAdminCommand,
		commandsCommand,
		statsCommand,
		formCommand,
		configCommand,
		upgradeCommand,
		configContextMenu,
		upgradeContextMenu,
		alertmeCommand,
		userdiagCommand,
		bpCommand,
		affiliateCommand,
		nomicCommand,
		cfCommand,
		deCommand,
		shifumiCommand,
		infosCommand,
		calcCommand,
		bvnCommand,
		faqCommand,
		rulesCommand,
	],
	components: [
		spamActionButton,
		staffRolesSelect,
		voteButton,
		commandCreateModal,
		commandEditModal,
		templateEditModal,
		bpModal,
		affiliateMultiModal,
	],
	events: [
		clientReadyEvent,
		interactionCreateEvent,
		clientErrorEvent,
		shardErrorEvent,
		messageCreateEvent,
		spamMessageUpdateEvent,
		messageReactionAddEvent,
		voiceStateUpdateEvent,
		channelDeleteEvent,
		channelUpdateEvent,
		voiceChannelsStartupEvent,
		guildBanAddEvent,
		guildBanRemoveEvent,
		messageDeleteEvent,
		memberJoinEvent,
		memberLeaveEvent,
		memberUpdateEvent,
		joinRoleStartupEvent,
	],
}
