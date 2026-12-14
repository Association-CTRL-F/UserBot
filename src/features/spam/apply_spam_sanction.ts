import type { GuildMember } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { SPAM_THRESHOLDS } from './detection/spam_thresholds.ts'
import type { SpamSanctionResult } from './spam_sanction_result.ts'
import { SPAM_SANCTION_TYPE } from './spam_sanction_type.ts'

const REASON = 'Spam cross-salons détecté automatiquement par le bot'

/** Timeout de 12 h si possible, sinon rôle Muted. */
export async function applySpamSanction(
	member: GuildMember,
	context: AppContext,
): Promise<SpamSanctionResult> {
	if (member.moderatable) {
		try {
			await member.timeout(SPAM_THRESHOLDS.timeoutMs, REASON)
			return { ok: true, type: SPAM_SANCTION_TYPE.timeout, label: 'Timeout 12 heures' }
		} catch (error) {
			context.logger.warn({ error, userId: member.id }, 'Timeout anti-spam impossible')
		}
	}

	const mutedRoleId = context.config.current.guild.roles.MUTED_ROLE_ID
	if (mutedRoleId !== null && member.manageable && !member.roles.cache.has(mutedRoleId)) {
		try {
			await member.roles.add(mutedRoleId, REASON)
			return { ok: true, type: SPAM_SANCTION_TYPE.muteRole, label: 'Rôle Muted' }
		} catch (error) {
			context.logger.warn(
				{ error, userId: member.id },
				'Ajout du rôle Muted anti-spam impossible',
			)
		}
	}

	return {
		ok: false,
		type: SPAM_SANCTION_TYPE.none,
		label: 'Aucune',
		error: 'Impossible de timeout ni de mute ce membre',
	}
}
