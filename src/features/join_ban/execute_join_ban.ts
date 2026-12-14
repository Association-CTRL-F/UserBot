import type { GuildMember, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { banMember } from '../moderation/bans/ban_member.ts'
import { buildBanDm } from '../moderation/bans/build_ban_dm.ts'
import { describeJoinBanDmReaction } from './describe_join_ban_dm_reaction.ts'

const DELETE_MESSAGE_SECONDS = 7 * 24 * 60 * 60
const AUDIT_REASON_MAX_LENGTH = 512

type JoinBanInput = {
	readonly context: AppContext
	readonly joinLogMessage: Message<true>
	readonly moderator: GuildMember
	readonly targetUserId: string
	readonly reason: string
}

/**
 * Bannit le membre choisi par réaction via le flux commun (message privé, bans_logs, log du
 * serveur) et indique l'issue par des réactions sur le log d'arrivée : 📩 / ⛔ / ⚠️ pour le
 * message privé, puis 🚪 (banni) ou ❌ (échec).
 */
export async function executeJoinBan(input: Readonly<JoinBanInput>): Promise<void> {
	const { context, joinLogMessage, moderator, reason } = input
	try {
		const result = await banMember({
			context,
			guild: joinLogMessage.guild,
			moderator,
			targetUserId: input.targetUserId,
			auditReason: `${moderator.user.tag} : ${reason}`.slice(0, AUDIT_REASON_MAX_LENGTH),
			logReason: `${reason} (réaction)`,
			deleteMessageSeconds: DELETE_MESSAGE_SECONDS,
			dmEmbed: await buildBanDm(context, joinLogMessage.guild, reason),
		})
		const dmReaction = describeJoinBanDmReaction(result.dmStatus)
		if (dmReaction !== null) {
			await joinLogMessage.react(dmReaction).catch(() => null)
		}
		await joinLogMessage.react('🚪').catch(() => null)
	} catch (error) {
		context.logger.warn(
			{ error, userId: input.targetUserId, moderatorId: moderator.id },
			"Bannissement par réaction à l'arrivée impossible",
		)
		await joinLogMessage.react('❌').catch(() => null)
	}
}
