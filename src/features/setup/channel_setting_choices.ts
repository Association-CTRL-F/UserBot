import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import type { SettingChoice } from './setting_choice.ts'

export type ChannelSettingKey = keyof GuildConfig['guild']['channels']

/** Salons configurables avec `/setup channel`, dans l'ordre d'affichage. */
export const CHANNEL_SETTING_CHOICES: readonly SettingChoice<ChannelSettingKey>[] = [
	{ name: 'Départs / arrivées', value: 'LEAVE_JOIN_CHANNEL_ID' },
	{ name: 'Signalements', value: 'REPORT_CHANNEL_ID' },
	{ name: 'Logs messages', value: 'LOGS_MESSAGES_CHANNEL_ID' },
	{ name: 'Logs bannissements', value: 'LOGS_BANS_CHANNEL_ID' },
	{ name: 'Logs rôles', value: 'LOGS_ROLES_CHANNEL_ID' },
	{ name: 'Médiation', value: 'MEDIATION_CHANNEL_ID' },
	{ name: 'Configuration', value: 'CONFIG_CHANNEL_ID' },
	{ name: 'Upgrade', value: 'UPGRADE_CHANNEL_ID' },
	{ name: 'Blabla', value: 'BLABLA_CHANNEL_ID' },
	{ name: 'Bons plans', value: 'BP_CHANNEL_ID' },
]
