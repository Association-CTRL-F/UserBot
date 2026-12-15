import type { Guild, GuildMember } from 'discord.js'
import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import { CHANNEL_REQUIREMENTS } from './channel_requirements.ts'
import { CHANNEL_SETTING_CHOICES } from './channel_setting_choices.ts'
import { describeChannelAccess } from './describe_channel_access.ts'
import { describeChannelListAccess } from './describe_channel_list_access.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'
import { MANAGER_REQUIREMENTS } from './manager_requirements.ts'
import { MANAGER_SETTING_CHOICES } from './manager_setting_choices.ts'
import { readChannelAccess } from './read_channel_access.ts'

/**
 * Vérifie que chaque salon configuré existe, que le bot le voit et qu'il y a les permissions
 * nécessaires ; une ligne par salon, puis une par liste `managers`.
 */
export async function checkConfiguredChannels(
	guild: Guild,
	me: GuildMember,
	config: Readonly<GuildConfig['guild']>,
): Promise<readonly DiagnosticLine[]> {
	const channels = Promise.all(
		CHANNEL_SETTING_CHOICES.map(async ({ name, value: key }): Promise<DiagnosticLine> => {
			const label = `Salon « ${name} »`
			const channelId = config.channels[key]
			if (channelId === null) {
				return { status: 'skipped', label: `${label} non configuré` }
			}
			const access = await readChannelAccess(guild, me, channelId, CHANNEL_REQUIREMENTS[key])
			return describeChannelAccess(label, channelId, access)
		}),
	)
	const managers = Promise.all(
		MANAGER_SETTING_CHOICES.map(async ({ name, value: key }): Promise<DiagnosticLine> => {
			const label = `Liste « ${name} »`
			const ids = config.managers[key]
			if (ids.length === 0) {
				return { status: 'skipped', label: `${label} vide` }
			}
			const entries = await Promise.all(
				ids.map(async (channelId) => ({
					channelId,
					access: await readChannelAccess(
						guild,
						me,
						channelId,
						MANAGER_REQUIREMENTS[key],
					),
				})),
			)
			return describeChannelListAccess(label, entries, 'error')
		}),
	)
	return [...(await channels), ...(await managers)]
}
