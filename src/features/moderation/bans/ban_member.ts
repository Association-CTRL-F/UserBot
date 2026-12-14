import { AttachmentBuilder, DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { EmbedBuilder, Guild, GuildMember } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import type { ProofFile } from '../download_proof.ts'
import { BanFailedError } from './ban_failed_error.ts'
import { BanTargetNotAllowedError } from './ban_target_not_allowed_error.ts'
import { BansLogRepository } from './bans_log_repository.ts'
import { postToBansLogChannel } from './post_to_bans_log_channel.ts'
import { buildBanLogEmbed } from './build_ban_log_embed.ts'
import { ensureTargetHierarchy } from '../ensure_target_hierarchy.ts'
import { liftTimeoutBeforeBan } from './lift_timeout_before_ban.ts'
import type { RestoreTimeout } from './lift_timeout_before_ban.ts'
import { sendBanDm } from './send_ban_dm.ts'
import type { BanDmStatus } from './send_ban_dm.ts'

export type BanMemberInput = {
	readonly context: AppContext
	readonly guild: Guild
	readonly moderator: GuildMember
	readonly targetUserId: string
	/** Raison inscrite dans le journal d'audit Discord. */
	readonly auditReason: string
	/** Raison inscrite dans `bans_logs` et dans l'embed du salon de logs. */
	readonly logReason: string
	readonly deleteMessageSeconds: number
	/** Message privé envoyé avant le ban ; `null` pour ne rien envoyer. */
	readonly dmEmbed: EmbedBuilder | null
	/** Preuve ré-envoyée en fichier avec le log de bannissement. */
	readonly proof?: ProofFile | null
}

export type BanMemberResult = {
	readonly dmStatus: BanDmStatus
	/** Faux si l'écriture dans `bans_logs` a échoué (le ban, lui, a réussi). */
	readonly banLogSaved: boolean
	/** Faux si le salon de logs est absent ou si l'envoi a échoué. */
	readonly logPosted: boolean
}

/**
 * Bannit un utilisateur : contrôle de hiérarchie, message privé facultatif, ban, puis trace dans
 * `bans_logs` et dans le salon de logs. Lève `BanTargetNotAllowedError` ou `BanFailedError` ;
 * une fois le ban effectué, les échecs de trace sont journalisés mais n'annulent rien.
 */
export async function banMember(input: Readonly<BanMemberInput>): Promise<BanMemberResult> {
	const { context, guild, moderator, targetUserId } = input
	const targetMember = await guild.members.fetch(targetUserId).catch(() => null)

	const hierarchy = ensureTargetHierarchy({
		moderatorId: moderator.id,
		guildOwnerId: guild.ownerId,
		moderatorHighestRolePosition: moderator.roles.highest.position,
		target: targetMember && {
			id: targetMember.id,
			highestRolePosition: targetMember.roles.highest.position,
		},
	})
	if (!hierarchy.allowed) {
		throw new BanTargetNotAllowedError(hierarchy.reason)
	}
	if (targetMember && !targetMember.bannable) {
		throw new BanTargetNotAllowedError("Je n'ai pas les permissions pour bannir ce membre.")
	}

	const dm = await sendBanDm(targetMember, input.dmEmbed, context.logger)

	// Un timeout survit au ban : le membre le retrouverait en revenant après un déban.
	let restoreTimeout: RestoreTimeout = () => Promise.resolve()
	try {
		restoreTimeout = await liftTimeoutBeforeBan(targetMember)
	} catch (error) {
		context.logger.warn(
			{ error, targetUserId },
			'Levée du timeout avant bannissement impossible',
		)
	}

	try {
		await guild.members.ban(targetUserId, {
			deleteMessageSeconds: input.deleteMessageSeconds,
			reason: input.auditReason,
		})
	} catch (error) {
		await dm.message?.delete().catch(() => null)
		await restoreTimeout().catch((restoreError: unknown) => {
			context.logger.error(
				{ error: restoreError, targetUserId },
				'Rétablissement du timeout impossible après un bannissement en échec',
			)
		})
		const missingPermissions =
			error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.MissingPermissions
		throw new BanFailedError(
			missingPermissions
				? "Je n'ai pas les permissions pour bannir ce membre."
				: 'Impossible de bannir ce membre.',
			{ cause: error },
		)
	}

	const targetUser =
		targetMember?.user ?? (await context.client.users.fetch(targetUserId).catch(() => null))

	let banLogSaved = true
	try {
		await new BansLogRepository(context.db.moderation).insert({
			discordId: targetUserId,
			username: targetUser?.username ?? targetUserId,
			avatar: targetUser?.avatar ?? null,
			executorId: moderator.id,
			executorUsername: moderator.user.username,
			reason: input.logReason,
			timestamp: Math.round(Date.now() / 1000),
		})
	} catch (error) {
		banLogSaved = false
		context.logger.error(
			{ error, targetUserId },
			'Écriture du bannissement dans bans_logs impossible',
		)
	}

	const logPosted = await postToBansLogChannel(context, guild, {
		embeds: [
			buildBanLogEmbed({
				moderator: moderator.user,
				targetUser,
				targetUserId,
				logReason: input.logReason,
				proofImageName: input.proof?.isImage === true ? input.proof.name : null,
			}),
		],
		files: input.proof
			? [new AttachmentBuilder(input.proof.data, { name: input.proof.name })]
			: [],
	})

	return { dmStatus: dm.status, banLogSaved, logPosted }
}
