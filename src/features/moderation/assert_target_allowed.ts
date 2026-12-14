import type { Guild, GuildMember } from 'discord.js'
import { ensureTargetHierarchy } from './ensure_target_hierarchy.ts'
import { ModerationTargetNotAllowedError } from './moderation_target_not_allowed_error.ts'

/** Lève `ModerationTargetNotAllowedError` si le modérateur ne peut pas agir sur la cible. */
export function assertTargetAllowed(
	guild: Guild,
	moderator: GuildMember,
	target: GuildMember | null,
): void {
	const result = ensureTargetHierarchy({
		moderatorId: moderator.id,
		guildOwnerId: guild.ownerId,
		moderatorHighestRolePosition: moderator.roles.highest.position,
		target: target && { id: target.id, highestRolePosition: target.roles.highest.position },
	})
	if (!result.allowed) {
		throw new ModerationTargetNotAllowedError(result.reason)
	}
}
