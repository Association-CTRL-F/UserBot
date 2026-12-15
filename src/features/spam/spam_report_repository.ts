import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { spamExplanationSchema } from './spam_explanation.ts'
import type { SpamExplanation } from './spam_explanation.ts'
import { SPAM_REPORT_STATUS } from './spam_report_status.ts'
import type { SpamReportDecision, SpamReportStatus } from './spam_report_status.ts'

const DAY_MS = 24 * 60 * 60 * 1000

export type CreateSpamReportInput = {
	readonly reportId: string
	readonly guildId: string
	readonly userId: string
	readonly reportMessageId: string
	readonly sanctionType: string
	/** Plus petit score de similarité parmi les messages détectés (0 à 1). */
	readonly score: number
	readonly explanation: SpamExplanation
}

export type SpamReport = {
	readonly reportId: string
	readonly guildId: string
	readonly userId: string
	readonly reportMessageId: string | null
	readonly sanctionType: string
	readonly status: SpamReportStatus
	readonly score: number | null
	/** `null` si aucune explication n'est enregistrée ou si son JSON est invalide. */
	readonly explanation: SpamExplanation | null
	readonly handledBy: string | null
}

function parseStatus(value: string): SpamReportStatus {
	return Object.values(SPAM_REPORT_STATUS).find((status) => status === value) ?? 'pending'
}

function parseExplanation(raw: string | null): SpamExplanation | null {
	if (raw === null) {
		return null
	}
	try {
		const result = spamExplanationSchema.safeParse(JSON.parse(raw))
		return result.success ? result.data : null
	} catch {
		return null
	}
}

export class SpamReportRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async create(input: Readonly<CreateSpamReportInput>): Promise<void> {
		await this.#db
			.insertInto('spam_reports')
			.values({
				report_id: input.reportId,
				guild_id: input.guildId,
				user_id: input.userId,
				report_message_id: input.reportMessageId,
				sanction_type: input.sanctionType,
				status: SPAM_REPORT_STATUS.pending,
				score: input.score,
				explanation: JSON.stringify(spamExplanationSchema.parse(input.explanation)),
			})
			.execute()
	}

	async findByReportId(reportId: string): Promise<SpamReport | null> {
		const row = await this.#db
			.selectFrom('spam_reports')
			.selectAll()
			.where('report_id', '=', reportId)
			.executeTakeFirst()
		if (!row) {
			return null
		}
		return {
			reportId: row.report_id,
			guildId: row.guild_id,
			userId: row.user_id,
			reportMessageId: row.report_message_id,
			sanctionType: row.sanction_type,
			status: parseStatus(row.status),
			score: row.score,
			explanation: parseExplanation(row.explanation),
			handledBy: row.handled_by,
		}
	}

	/**
	 * Prend la décision de façon atomique : seul le premier appel sur un signalement `pending`
	 * renvoie `true`, ce qui évite qu'un double clic exécute deux fois l'action.
	 */
	async resolve(
		reportId: string,
		status: SpamReportDecision,
		handledBy: string,
	): Promise<boolean> {
		const result = await this.#db
			.updateTable('spam_reports')
			.set({ status, handled_by: handledBy, handled_at: new Date() })
			.where('report_id', '=', reportId)
			.where('status', '=', SPAM_REPORT_STATUS.pending)
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Annule une décision prise par `resolve` quand l'action a échoué, pour qu'un modérateur puisse réessayer. */
	async reopen(reportId: string, status: SpamReportDecision): Promise<boolean> {
		const result = await this.#db
			.updateTable('spam_reports')
			.set({ status: SPAM_REPORT_STATUS.pending, handled_by: null, handled_at: null })
			.where('report_id', '=', reportId)
			.where('status', '=', status)
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Supprime les signalements traités créés il y a plus de `days` jours ; renvoie leur nombre. */
	async purgeHandledOlderThan(days: number): Promise<number> {
		const limit = new Date(Date.now() - days * DAY_MS)
		const result = await this.#db
			.deleteFrom('spam_reports')
			.where('status', '!=', SPAM_REPORT_STATUS.pending)
			.where('created_at', '<', limit)
			.executeTakeFirst()
		return Number(result.numDeletedRows)
	}
}
