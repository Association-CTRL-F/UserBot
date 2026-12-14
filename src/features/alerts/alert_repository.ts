import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { isDuplicateEntryError } from '../../shared/is_duplicate_entry_error.ts'
import { AlertDuplicateError } from './alert_duplicate_error.ts'
import { AlertLimitReachedError } from './alert_limit_reached_error.ts'
import { MAX_ALERTS_PER_USER } from './max_alerts_per_user.ts'

/** Identifiant de serveur des alertes globales (valables sur tous les serveurs). */
const GLOBAL_GUILD_ID = '0'

export type Alert = {
	readonly id: string
	readonly userId: string
	readonly triggerText: string
	readonly cooldownSeconds: number
}

export type CreateAlertInput = {
	readonly guildId: string
	readonly userId: string
	readonly triggerText: string
}

type AlertRow = {
	readonly id: string
	readonly user_id: string
	readonly trigger_text: string
	readonly cooldown_seconds: number
}

const COLUMNS = ['id', 'user_id', 'trigger_text', 'cooldown_seconds'] as const

function toAlert(row: Readonly<AlertRow>): Alert {
	return {
		id: row.id,
		userId: row.user_id,
		triggerText: row.trigger_text,
		cooldownSeconds: row.cooldown_seconds,
	}
}

export class AlertRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	/** Alertes actives du serveur, alertes globales comprises. */
	async listActive(guildId: string): Promise<readonly Alert[]> {
		const rows = await this.#db
			.selectFrom('user_alerts')
			.select(COLUMNS)
			.where('guild_id', 'in', [guildId, GLOBAL_GUILD_ID])
			.where('is_active', '=', 1)
			.execute()
		return rows.map(toAlert)
	}

	/** Alertes du membre sur ce serveur (actives ou non), de la plus ancienne à la plus récente. */
	async listByUser(guildId: string, userId: string): Promise<readonly Alert[]> {
		const rows = await this.#db
			.selectFrom('user_alerts')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.orderBy('id')
			.execute()
		return rows.map(toAlert)
	}

	/**
	 * Crée l'alerte et renvoie son identifiant. Lève `AlertLimitReachedError` au-delà de
	 * `MAX_ALERTS_PER_USER` alertes et `AlertDuplicateError` si le membre a déjà ce texte.
	 */
	async create(input: Readonly<CreateAlertInput>): Promise<string> {
		try {
			return await this.#db.transaction().execute(async (trx) => {
				const existing = await trx
					.selectFrom('user_alerts')
					.select('id')
					.where('guild_id', '=', input.guildId)
					.where('user_id', '=', input.userId)
					.forUpdate()
					.execute()
				if (existing.length >= MAX_ALERTS_PER_USER) {
					throw new AlertLimitReachedError(
						`Tu as déjà atteint la limite de ${MAX_ALERTS_PER_USER} alertes 😕`,
					)
				}
				const result = await trx
					.insertInto('user_alerts')
					.values({
						guild_id: input.guildId,
						user_id: input.userId,
						trigger_text: input.triggerText,
					})
					.executeTakeFirstOrThrow()
				return String(result.insertId)
			})
		} catch (error) {
			if (isDuplicateEntryError(error)) {
				throw new AlertDuplicateError('Tu as déjà une alerte sur ce texte 😕')
			}
			throw error
		}
	}

	/** Supprime l'alerte si elle appartient au membre ; `false` sinon. */
	async deleteOwned(guildId: string, userId: string, alertId: string): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('user_alerts')
			.where('id', '=', alertId)
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	/** Supprime toutes les alertes du membre sur ce serveur (départ du serveur) ; renvoie leur nombre. */
	async deleteAllByUser(guildId: string, userId: string): Promise<number> {
		const result = await this.#db
			.deleteFrom('user_alerts')
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.executeTakeFirst()
		return Number(result.numDeletedRows)
	}
}
