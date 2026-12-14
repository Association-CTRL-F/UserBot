import { userMention } from 'discord.js'
import type { ButtonInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { banMember } from '../moderation/bans/ban_member.ts'
import { describeBanDmStatus } from '../moderation/bans/describe_ban_dm_status.ts'
import { TemplateRepository } from '../templates/template_repository.ts'
import { buildScamBanDm } from './build_scam_ban_dm.ts'
import { liftSpamSanction } from './lift_spam_sanction.ts'
import type { SpamAction } from './spam_action.ts'
import type { SpamDecisionOutcome } from './spam_decision_outcome.ts'
import type { SpamReport } from './spam_report_repository.ts'

const BAN_DELETE_MESSAGE_SECONDS = 7 * 86_400

/** Exécute la décision d'un modérateur sur un signalement déjà pris en charge. Lève en cas d'échec. */
export async function performSpamAction(
	action: SpamAction,
	interaction: ButtonInteraction<'cached'>,
	report: Readonly<SpamReport>,
	context: AppContext,
): Promise<SpamDecisionOutcome> {
	switch (action) {
		case 'ban': {
			const result = await banMember({
				context,
				guild: interaction.guild,
				moderator: interaction.member,
				targetUserId: report.userId,
				auditReason: `Spam cross-salons validé par ${interaction.user.tag}`,
				logReason: 'spam cross-salons validé manuellement',
				deleteMessageSeconds: BAN_DELETE_MESSAGE_SECONDS,
				dmEmbed: await buildScamBanDm(
					interaction.guild,
					new TemplateRepository(context.db.userbot),
				),
			})
			return {
				color: '#C9572A',
				text: `Ban validé par ${userMention(interaction.user.id)}${describeBanDmStatus(result.dmStatus)}`,
			}
		}
		case 'lift': {
			const lifted = await liftSpamSanction(
				interaction.guild,
				report.userId,
				report.sanctionType,
				context,
			)
			return {
				color: '#57C92A',
				text: lifted
					? `Sanction automatique levée par ${userMention(interaction.user.id)}`
					: `Aucune sanction automatique active n'était présente sur <@${report.userId}>`,
			}
		}
		case 'keep':
			return {
				color: '#F1C40F',
				text: `Sanction conservée par ${userMention(interaction.user.id)}`,
			}
	}
}
