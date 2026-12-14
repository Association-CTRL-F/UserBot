import type { GuildMember } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { computeSanitizedNickname } from './compute_sanitized_nickname.ts'
import { NICKNAME_RETRY_DELAY_MS, nicknameAttemptsCache } from './nickname_attempts_cache.ts'

/**
 * Remplace le pseudo d'un membre dont le nom affiché contient des caractères interdits.
 * Au plus une tentative par heure et par membre, même en cas d'échec ; les erreurs sont journalisées.
 */
export async function sanitizeMemberNickname(
	member: GuildMember,
	context: AppContext,
): Promise<void> {
	if (member.user.bot || !member.manageable) {
		return
	}
	const target = computeSanitizedNickname(member.displayName, member.user.username, member.id)
	if (target === null || member.nickname === target) {
		return
	}
	const key = `${member.guild.id}:${member.id}`
	if (nicknameAttemptsCache.has(key)) {
		return
	}
	nicknameAttemptsCache.set(key, true, NICKNAME_RETRY_DELAY_MS)
	try {
		await member.setNickname(target, 'Pseudo non conforme')
	} catch (error) {
		context.logger.warn({ error, userId: member.id }, 'Échec de la correction du pseudo')
	}
}
