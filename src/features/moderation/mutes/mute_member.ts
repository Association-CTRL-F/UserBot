import type { GuildMember } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { assertTargetAllowed } from '../assert_target_allowed.ts'
import { describeSanctionDmStatus } from '../describe_sanction_dm_status.ts'
import { ModerationInvalidInputError } from '../moderation_invalid_input_error.ts'
import { ModerationTargetNotAllowedError } from '../moderation_target_not_allowed_error.ts'
import { ModerationTargetNotFoundError } from '../moderation_target_not_found_error.ts'
import { sendSanctionDm } from '../send_sanction_dm.ts'
import { buildMuteDm } from './build_mute_dm.ts'
import { MuteRepository } from './mute_repository.ts'

type MuteMemberInput = {
	readonly context: AppContext
	readonly moderator: GuildMember
	readonly memberId: string
	readonly mutedRoleId: string
	readonly reason: string
	readonly minutes: number
	readonly endsAt: Date
}

export type MuteMemberResult = {
	readonly member: GuildMember
	/** Précision sur la réussite (ex. message privé non envoyé), `null` si rien à signaler. */
	readonly note: string | null
}

/** Mute un membre : contrôles, enregistrement, rôle Muted, message privé. Lève une `UserError` si impossible. */
export async function muteMember(input: Readonly<MuteMemberInput>): Promise<MuteMemberResult> {
	const { context, moderator, mutedRoleId } = input
	const guild = moderator.guild
	const member = await guild.members.fetch(input.memberId).catch(() => null)
	if (member === null) {
		throw new ModerationTargetNotFoundError('membre introuvable')
	}
	if (member.user.bot) {
		throw new ModerationInvalidInputError('les bots ne peuvent pas être mutés')
	}
	assertTargetAllowed(guild, moderator, member)
	if (!member.manageable) {
		throw new ModerationTargetNotAllowedError('je ne peux pas gérer les rôles de ce membre')
	}

	const repository = new MuteRepository(context.db.userbot)
	await repository.activate({
		guildId: guild.id,
		userId: member.id,
		moderatorUserId: moderator.id,
		reason: input.reason,
		startsAt: new Date(),
		endsAt: input.endsAt,
	})
	try {
		await member.roles.add(mutedRoleId, `${moderator.user.tag} : ${input.reason}`.slice(0, 512))
	} catch (error) {
		await repository.revoke(guild.id, member.id)
		throw error
	}

	const dmStatus = await sendSanctionDm(
		member.user,
		await buildMuteDm(context, guild, input.reason, input.minutes),
		context.logger,
	)
	const dmNote = describeSanctionDmStatus(dmStatus)
	return { member, note: dmNote === '' ? null : dmNote.replace('ℹ️ ', '') }
}
