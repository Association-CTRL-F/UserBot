import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import type { SettingChoice } from './setting_choice.ts'

export type ManagerSettingKey = keyof GuildConfig['guild']['managers']

/** Listes de salons configurables avec `/setup manager`, dans l'ordre d'affichage. */
export const MANAGER_SETTING_CHOICES: readonly SettingChoice<ManagerSettingKey>[] = [
	{ name: 'Création de vocaux', value: 'VOICE_MANAGER_CHANNELS_IDS' },
	{ name: 'Sans logs', value: 'NOLOGS_MANAGER_CHANNELS_IDS' },
	{ name: 'Sans texte', value: 'NOTEXT_MANAGER_CHANNELS_IDS' },
	{ name: 'Threads automatiques', value: 'THREADS_MANAGER_CHANNELS_IDS' },
]
