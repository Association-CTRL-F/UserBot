import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import type { SettingChoice } from './setting_choice.ts'

export type RoleSettingKey = keyof GuildConfig['guild']['roles']

/** Rôles configurables avec `/setup role`, dans l'ordre d'affichage. */
export const ROLE_SETTING_CHOICES: readonly SettingChoice<RoleSettingKey>[] = [
	{ name: 'Membres', value: 'MEMBER_ROLE_ID' },
	{ name: 'Nouveau membre', value: 'JOIN_ROLE_ID' },
	{ name: 'Muted', value: 'MUTED_ROLE_ID' },
	{ name: 'Staff éditeurs', value: 'STAFF_EDITEURS_ROLE_ID' },
	{ name: 'Modérateurs', value: 'MODO_ROLE_ID' },
	{ name: 'Certifiés', value: 'CERTIF_ROLE_ID' },
]
