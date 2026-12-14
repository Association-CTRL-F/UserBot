import type { Guild } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { SPAM_SANCTION_TYPE } from './spam_sanction_type.ts'

const REASON = 'Sanction automatique levée par la modération'

/** Retire la sanction automatique du membre. Renvoie `false` s'il n'y avait rien à lever. */
export async function liftSpamSanction(
	guild: Guild,
	userId: string,
	sanctionType: string,
	context: AppContext,
): Promise<boolean> {
	const member = await guild.members.fetch(userId).catch(() => null)
	if (!member) {
		return false
	}

	if (sanctionType === SPAM_SANCTION_TYPE.timeout) {
		if (!member.moderatable) {
			return false
		}
		await member.timeout(null, REASON)
		return true
	}

	if (sanctionType === SPAM_SANCTION_TYPE.muteRole) {
		const mutedRoleId = context.config.current.guild.roles.MUTED_ROLE_ID
		if (mutedRoleId === null || !member.roles.cache.has(mutedRoleId)) {
			return false
		}
		await member.roles.remove(mutedRoleId, REASON)
		return true
	}

	return false
}
