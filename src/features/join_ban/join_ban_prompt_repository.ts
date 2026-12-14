import type { Kysely, Selectable } from 'kysely'
import type { JoinBanPromptsTable } from '../../core/database/tables/join_ban_prompts_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import type { JoinBanPrompt } from './join_ban_prompt.ts'

const DAY_MS = 24 * 60 * 60 * 1000

type NewJoinBanPrompt = {
	readonly messageId: string
	readonly guildId: string
	readonly channelId: string
	readonly userId: string
	readonly expiresAt: Date
}

function toPrompt(row: Selectable<JoinBanPromptsTable>): JoinBanPrompt {
	return {
		messageId: row.message_id,
		guildId: row.guild_id,
		channelId: row.channel_id,
		userId: row.user_id,
		status: row.status,
		selectedEmoji: row.selected_emoji,
		moderatorUserId: row.moderator_user_id,
		expiresAt: row.expires_at,
	}
}

/**
 * Propositions de ban par réaction (table `join_ban_prompts`). Chaque transition est un UPDATE
 * conditionnel sur l'état attendu : une seule des demandes concurrentes l'emporte.
 */
export class JoinBanPromptRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async create(input: Readonly<NewJoinBanPrompt>): Promise<void> {
		await this.#db
			.insertInto('join_ban_prompts')
			.values({
				message_id: input.messageId,
				guild_id: input.guildId,
				channel_id: input.channelId,
				user_id: input.userId,
				expires_at: input.expiresAt,
			})
			.execute()
	}

	/** Proposition encore en cours (attente ou confirmation, non échue) sur ce message. */
	async findActive(messageId: string): Promise<JoinBanPrompt | null> {
		const row = await this.#db
			.selectFrom('join_ban_prompts')
			.selectAll()
			.where('message_id', '=', messageId)
			.where('status', 'in', ['watching', 'confirming'])
			.where('expires_at', '>', new Date())
			.executeTakeFirst()
		return row ? toPrompt(row) : null
	}

	/** `watching` → `confirming`. Renvoie `false` si un autre modérateur a déjà réagi. */
	async startConfirmation(
		messageId: string,
		emoji: string,
		moderatorUserId: string,
		confirmationEndsAt: Date,
	): Promise<boolean> {
		const result = await this.#db
			.updateTable('join_ban_prompts')
			.set({
				status: 'confirming',
				selected_emoji: emoji,
				moderator_user_id: moderatorUserId,
				expires_at: confirmationEndsAt,
			})
			.where('message_id', '=', messageId)
			.where('status', '=', 'watching')
			.where('expires_at', '>', new Date())
			.executeTakeFirst()
		return Number(result.numUpdatedRows) === 1
	}

	/** `confirming` → `done`, réservé au modérateur qui a choisi la réaction. */
	async markDone(messageId: string, moderatorUserId: string): Promise<boolean> {
		const result = await this.#db
			.updateTable('join_ban_prompts')
			.set({ status: 'done' })
			.where('message_id', '=', messageId)
			.where('status', '=', 'confirming')
			.where('moderator_user_id', '=', moderatorUserId)
			.where('expires_at', '>', new Date())
			.executeTakeFirst()
		return Number(result.numUpdatedRows) === 1
	}

	/** Propositions dont la phase en cours est échue. */
	async listDue(limit: number): Promise<readonly JoinBanPrompt[]> {
		const rows = await this.#db
			.selectFrom('join_ban_prompts')
			.selectAll()
			.where('status', 'in', ['watching', 'confirming'])
			.where('expires_at', '<=', new Date())
			.orderBy('expires_at')
			.limit(limit)
			.execute()
		return rows.map(toPrompt)
	}

	/** Passe une proposition échue à `expired` ; `false` si elle a changé d'état entre-temps. */
	async markExpired(messageId: string, from: 'watching' | 'confirming'): Promise<boolean> {
		const result = await this.#db
			.updateTable('join_ban_prompts')
			.set({ status: 'expired' })
			.where('message_id', '=', messageId)
			.where('status', '=', from)
			.where('expires_at', '<=', new Date())
			.executeTakeFirst()
		return Number(result.numUpdatedRows) === 1
	}

	/** Supprime les propositions terminées depuis plus de `days` jours ; renvoie leur nombre. */
	async purgeFinishedOlderThan(days: number): Promise<number> {
		const limit = new Date(Date.now() - days * DAY_MS)
		const result = await this.#db
			.deleteFrom('join_ban_prompts')
			.where('status', 'in', ['done', 'expired'])
			.where('updated_at', '<', limit)
			.executeTakeFirst()
		return Number(result.numDeletedRows)
	}
}
