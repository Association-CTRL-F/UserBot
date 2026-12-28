import { defineButton } from '../../app/interactions/define_button.ts'
import { InvalidSpamActionError } from './invalid_spam_action_error.ts'
import { buildSpamDecisionMessage } from './build_spam_decision_message.ts'
import { canHandleSpamAction } from './can_handle_spam_action.ts'
import { performSpamAction } from './perform_spam_action.ts'
import { SPAM_ACTION_PREFIX, parseSpamAction } from './spam_action.ts'
import { SpamActionDeniedError } from './spam_action_denied_error.ts'
import { SpamReportAlreadyHandledError } from './spam_report_already_handled_error.ts'
import { SpamReportNotFoundError } from './spam_report_not_found_error.ts'
import { SpamReportRepository } from './spam_report_repository.ts'
import { SPAM_REPORT_STATUS } from './spam_report_status.ts'
import type { SpamReportDecision } from './spam_report_status.ts'

const DECISION_BY_ACTION = {
	ban: SPAM_REPORT_STATUS.banned,
	lift: SPAM_REPORT_STATUS.lifted,
	keep: SPAM_REPORT_STATUS.kept,
} as const satisfies Record<string, SpamReportDecision>

/**
 * Boutons Ban / Retirer la sanction / Conserver du rapport de spam (`spam-action:<action>:<reportId>`).
 * La permission dépend de l'action, elle est donc vérifiée ici et non par le routeur.
 */
export const spamActionButton = defineButton({
	kind: 'button',
	prefix: SPAM_ACTION_PREFIX,
	permission: null,
	execute: async (interaction, args, context) => {
		const [actionArgument, reportId] = args
		const action = parseSpamAction(actionArgument)
		if (action === null || !reportId) {
			throw new InvalidSpamActionError('Action inconnue.')
		}

		const audit = async (eventType: string): Promise<void> => {
			try {
				await context.audit.record({
					guildId: interaction.guildId,
					actorUserId: interaction.user.id,
					eventType,
					targetType: 'spam_report',
					targetId: reportId,
					correlationId: null,
					payload: { action },
				})
			} catch (error) {
				context.logger.warn(
					{ error, reportId },
					"Écriture de l'évènement d'audit impossible",
				)
			}
		}

		// Permissions du serveur et non `interaction.memberPermissions`, calculées dans le salon : celui
		// des signalements refuse « Gérer les messages » au Staff pour protéger les rapports.
		if (!canHandleSpamAction(interaction.member.permissions)) {
			await audit('spam_report.denied')
			throw new SpamActionDeniedError(
				"Tu n'as pas les permissions pour traiter ce signalement.",
			)
		}

		await interaction.deferUpdate()

		const repository = new SpamReportRepository(context.db.userbot)
		const report = await repository.findByReportId(reportId)
		if (report === null) {
			throw new SpamReportNotFoundError('Signalement introuvable.')
		}

		// Prise en charge atomique : un double clic ou deux modérateurs simultanés n'exécutent qu'une fois.
		const decision = DECISION_BY_ACTION[action]
		if (!(await repository.resolve(reportId, decision, interaction.user.id))) {
			throw new SpamReportAlreadyHandledError('Ce signalement a déjà été traité.')
		}

		let outcome
		try {
			outcome = await performSpamAction(action, interaction, report, context)
		} catch (error) {
			// L'action a échoué : le signalement redevient actionnable pour un autre essai.
			await repository.reopen(reportId, decision).catch((reopenError: unknown) => {
				context.logger.error(
					{ error: reopenError, reportId },
					'Réouverture du signalement impossible',
				)
			})
			throw error
		}

		await audit(`spam_report.${action}`)

		try {
			await interaction.message.edit(
				await buildSpamDecisionMessage(interaction.message, outcome, {
					tag: interaction.user.tag,
					avatarUrl: interaction.user.displayAvatarURL(),
				}),
			)
		} catch (error) {
			context.logger.warn({ error, reportId }, 'Mise à jour du rapport de spam impossible')
		}
	},
})
