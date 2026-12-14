import type { Guild, GuildMember } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { assertTargetAllowed } from '../assert_target_allowed.ts'
import { describeSanctionDmStatus } from '../describe_sanction_dm_status.ts'
import { ModerationTargetNotFoundError } from '../moderation_target_not_found_error.ts'
import { sendSanctionDm } from '../send_sanction_dm.ts'
import { buildUnmuteDm } from './build_unmute_dm.ts'
import { MuteRepository } from './mute_repository.ts'

type UnmuteMemberInput = {
	readonly context: AppContext
	readonly guild: Guild
	readonly moderator: GuildMember
	readonly memberId: string
	readonly mutedRoleId: string
}

export type UnmuteMemberResult = {
	/** Libellé affiché dans le compte rendu (tag, ou identifiant si le membre est parti). */
	readonly label: string
	readonly note: string | null
}

/** Lève le mute d'un membre, présent ou non sur le serveur. Lève une `UserError` si rien à lever. */
export async function unmuteMember(
	input: Readonly<UnmuteMemberInput>,
): Promise<UnmuteMemberResult> {
	const { context, guild, moderator } = input
	const repository = new MuteRepository(context.db.userbot)
	const member = await guild.members.fetch(input.memberId).catch(() => null)

	if (member === null) {
		// Le membre a quitté le serveur : on révoque quand même la ligne en base.
		if (!(await repository.revoke(guild.id, input.memberId))) {
			throw new ModerationTargetNotFoundError('membre introuvable et aucun mute actif')
		}
		return { label: input.memberId, note: "n'est plus sur le serveur, mute révoqué" }
	}

	assertTargetAllowed(guild, moderator, member)
	if (member.roles.cache.has(input.mutedRoleId)) {
		await member.roles.remove(input.mutedRoleId, `Unmute par ${moderator.user.tag}`)
	}
	await repository.revoke(guild.id, member.id)

	const dmStatus = await sendSanctionDm(
		member.user,
		await buildUnmuteDm(context, guild),
		context.logger,
	)
	const dmNote = describeSanctionDmStatus(dmStatus)
	return { label: member.user.tag, note: dmNote === '' ? null : dmNote.replace('ℹ️ ', '') }
}
