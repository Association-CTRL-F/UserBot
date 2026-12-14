import type { Kysely } from 'kysely'
import type { MessageReportStatus } from '../../core/database/tables/message_reports_table.ts'
import type { MessageReportSource } from '../../core/database/tables/message_report_reporters_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'

export type MessageReport = {
	readonly id: string
	readonly reportMessageId: string | null
	readonly status: MessageReportStatus
}

export type ReportReporter = {
	readonly userId: string
	readonly reportedAt: Date
}

export type CreateMessageReportInput = {
	readonly guildId: string
	readonly messageId: string
	readonly channelId: string
	readonly authorUserId: string
	readonly reporterUserId: string
	readonly source: MessageReportSource
}

export class MessageReportRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async findByMessageId(messageId: string): Promise<MessageReport | null> {
		const row = await this.#db
			.selectFrom('message_reports')
			.select(['id', 'report_message_id', 'status'])
			.where('message_id', '=', messageId)
			.executeTakeFirst()
		return row
			? { id: row.id, reportMessageId: row.report_message_id, status: row.status }
			: null
	}

	/**
	 * Crée le signalement et son premier signaleur. Renvoie `null` si le message est déjà signalé
	 * (clé unique sur `message_id`) : l'appelant doit alors ajouter un signaleur.
	 */
	async create(input: Readonly<CreateMessageReportInput>): Promise<string | null> {
		return await this.#db.transaction().execute(async (trx) => {
			const result = await trx
				.insertInto('message_reports')
				.ignore()
				.values({
					guild_id: input.guildId,
					message_id: input.messageId,
					channel_id: input.channelId,
					author_user_id: input.authorUserId,
				})
				.executeTakeFirstOrThrow()
			if ((result.numInsertedOrUpdatedRows ?? 0n) === 0n || result.insertId === undefined) {
				return null
			}
			const reportId = result.insertId.toString()
			await trx
				.insertInto('message_report_reporters')
				.values({
					report_id: reportId,
					reporter_user_id: input.reporterUserId,
					source: input.source,
				})
				.execute()
			return reportId
		})
	}

	/** Ajoute un signaleur ; `false` s'il avait déjà signalé ce message (clé primaire). */
	async addReporter(
		reportId: string,
		userId: string,
		source: MessageReportSource,
	): Promise<boolean> {
		const result = await this.#db
			.insertInto('message_report_reporters')
			.ignore()
			.values({ report_id: reportId, reporter_user_id: userId, source })
			.executeTakeFirstOrThrow()
		return (result.numInsertedOrUpdatedRows ?? 0n) > 0n
	}

	async listReporters(reportId: string): Promise<ReportReporter[]> {
		const rows = await this.#db
			.selectFrom('message_report_reporters')
			.select(['reporter_user_id', 'created_at'])
			.where('report_id', '=', reportId)
			.orderBy('created_at')
			.orderBy('reporter_user_id')
			.execute()
		return rows.map((row) => ({ userId: row.reporter_user_id, reportedAt: row.created_at }))
	}

	async setReportMessageId(reportId: string, reportMessageId: string): Promise<void> {
		await this.#db
			.updateTable('message_reports')
			.set({ report_message_id: reportMessageId })
			.where('id', '=', reportId)
			.execute()
	}

	async setStatus(reportId: string, status: MessageReportStatus): Promise<void> {
		await this.#db
			.updateTable('message_reports')
			.set({ status })
			.where('id', '=', reportId)
			.execute()
	}

	/** Supprime un signalement (et ses signaleurs, en cascade). */
	async delete(reportId: string): Promise<void> {
		await this.#db.deleteFrom('message_reports').where('id', '=', reportId).execute()
	}
}
