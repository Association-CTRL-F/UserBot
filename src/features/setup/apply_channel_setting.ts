import type { GuildConfig } from '../../core/config/guild_config_schema.ts'
import type { ChannelSettingKey } from './channel_setting_choices.ts'

/** Configuration candidate après `/setup channel` : le salon `channelId` remplace celui de `key`. */
export function applyChannelSetting(
	config: Readonly<GuildConfig>,
	key: ChannelSettingKey,
	channelId: string,
): unknown {
	return {
		...config,
		guild: { ...config.guild, channels: { ...config.guild.channels, [key]: channelId } },
	}
}
