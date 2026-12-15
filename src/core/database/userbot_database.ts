import type { AuditEventsTable } from './tables/audit_events_table.ts'
import type { CustomCommandTriggersTable } from './tables/custom_command_triggers_table.ts'
import type { CustomCommandsTable } from './tables/custom_commands_table.ts'
import type { GuildConfigOverridesTable } from './tables/guild_config_overrides_table.ts'
import type { GiveawayWinnersTable } from './tables/giveaway_winners_table.ts'
import type { GiveawaysTable } from './tables/giveaways_table.ts'
import type { JoinBanPromptsTable } from './tables/join_ban_prompts_table.ts'
import type { MessageReportReportersTable } from './tables/message_report_reporters_table.ts'
import type { MessageReportsTable } from './tables/message_reports_table.ts'
import type { MessageTemplatesTable } from './tables/message_templates_table.ts'
import type { ModerationMutesTable } from './tables/moderation_mutes_table.ts'
import type { PollVotesTable } from './tables/poll_votes_table.ts'
import type { RemindersTable } from './tables/reminders_table.ts'
import type { ScheduledTasksTable } from './tables/scheduled_tasks_table.ts'
import type { SchemaMigrationsTable } from './tables/schema_migrations_table.ts'
import type { SpamReportsTable } from './tables/spam_reports_table.ts'
import type { TemporaryVoiceChannelsTable } from './tables/temporary_voice_channels_table.ts'
import type { UserAlertsTable } from './tables/user_alerts_table.ts'

/**
 * Schéma de la base userbot (v7, voir config/BDD/userbot.sql).
 * Les types suivent ce que renvoie réellement mysql2 avec les options de `createDatabases` :
 * BIGINT en chaîne, DECIMAL en nombre, TINYINT(1) en nombre, DATETIME en Date, JSON en chaîne.
 */
export type UserbotDatabase = {
	audit_events: AuditEventsTable
	custom_command_triggers: CustomCommandTriggersTable
	custom_commands: CustomCommandsTable
	giveaway_winners: GiveawayWinnersTable
	guild_config_overrides: GuildConfigOverridesTable
	giveaways: GiveawaysTable
	join_ban_prompts: JoinBanPromptsTable
	message_report_reporters: MessageReportReportersTable
	message_reports: MessageReportsTable
	message_templates: MessageTemplatesTable
	moderation_mutes: ModerationMutesTable
	poll_votes: PollVotesTable
	reminders: RemindersTable
	scheduled_tasks: ScheduledTasksTable
	schema_migrations: SchemaMigrationsTable
	spam_reports: SpamReportsTable
	temporary_voice_channels: TemporaryVoiceChannelsTable
	user_alerts: UserAlertsTable
}
