import { EmbedBuilder } from 'discord.js'
import type { User } from 'discord.js'
import { formatDisplayNameAndId } from '../../shared/format_display_name_and_id.ts'

const LOG_COLOR = 0x00ff00

/** Entrée du salon de logs des rôles après un `/staff roles`. */
export function buildStaffRolesLogEmbed(
	user: User,
	displayName: string,
	selectedRoleIds: readonly string[],
	reason: string,
): EmbedBuilder {
	return new EmbedBuilder()
		.setColor(LOG_COLOR)
		.setTitle('Rôles modifiés')
		.setDescription(
			`${selectedRoleIds.map((roleId) => `- <@&${roleId}>`).join('\n')}\n\n**Raison :** ${reason}`,
		)
		.setAuthor({
			name: formatDisplayNameAndId(user, { displayName }),
			iconURL: user.displayAvatarURL(),
		})
		.setTimestamp(new Date())
}
