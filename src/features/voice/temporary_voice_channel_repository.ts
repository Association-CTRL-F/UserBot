import { sql } from 'kysely'
import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import type { TemporaryVoiceChannel } from './temporary_voice_channel.ts'

type Row = {
	readonly channel_id: string
	readonly owner_user_id: string | null
	readonly paired_text_channel_id: string | null
}

function toChannel(row: Readonly<Row>): TemporaryVoiceChannel {
	return {
		channelId: row.channel_id,
		ownerUserId: row.owner_user_id,
		pairedTextChannelId: row.paired_text_channel_id,
	}
}

const COLUMNS = ['channel_id', 'owner_user_id', 'paired_text_channel_id'] as const

/** Salons vocaux temporaires et leur salon textuel « No-mic » associé. */
export class TemporaryVoiceChannelRepository {
	readonly #db: Kysely<UserbotDatabase>

	constructor(db: Kysely<UserbotDatabase>) {
		this.#db = db
	}

	async insert(guildId: string, channelId: string, ownerUserId: string): Promise<void> {
		await this.#db
			.insertInto('temporary_voice_channels')
			.values({ guild_id: guildId, channel_id: channelId, owner_user_id: ownerUserId })
			.execute()
	}

	async findByChannelId(
		guildId: string,
		channelId: string,
	): Promise<TemporaryVoiceChannel | null> {
		const row = await this.#db
			.selectFrom('temporary_voice_channels')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.where('channel_id', '=', channelId)
			.executeTakeFirst()
		return row === undefined ? null : toChannel(row)
	}

	async findByPairedTextChannelId(
		guildId: string,
		textChannelId: string,
	): Promise<TemporaryVoiceChannel | null> {
		const row = await this.#db
			.selectFrom('temporary_voice_channels')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.where('paired_text_channel_id', '=', textChannelId)
			.executeTakeFirst()
		return row === undefined ? null : toChannel(row)
	}

	async listByGuild(guildId: string): Promise<readonly TemporaryVoiceChannel[]> {
		const rows = await this.#db
			.selectFrom('temporary_voice_channels')
			.select(COLUMNS)
			.where('guild_id', '=', guildId)
			.execute()
		return rows.map(toChannel)
	}

	/** Supprime la ligne ; renvoie vrai si elle existait. */
	async delete(guildId: string, channelId: string): Promise<boolean> {
		const result = await this.#db
			.deleteFrom('temporary_voice_channels')
			.where('guild_id', '=', guildId)
			.where('channel_id', '=', channelId)
			.executeTakeFirst()
		return result.numDeletedRows > 0n
	}

	/**
	 * Remplace le salon No-mic associé à condition qu'il vaille encore `expected` (compare-and-set) :
	 * deux `/nomic` simultanés ne peuvent pas créer deux salons. Vrai si la mise à jour a eu lieu.
	 */
	async setPairedTextChannel(
		guildId: string,
		channelId: string,
		expected: string | null,
		textChannelId: string | null,
	): Promise<boolean> {
		const result = await this.#db
			.updateTable('temporary_voice_channels')
			.set({ paired_text_channel_id: textChannelId })
			.where('guild_id', '=', guildId)
			.where('channel_id', '=', channelId)
			.where(sql<boolean>`paired_text_channel_id <=> ${expected}`)
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}

	/** Efface l'association quand le salon textuel a été supprimé ; vrai si une ligne était liée. */
	async clearPairedTextChannel(guildId: string, textChannelId: string): Promise<boolean> {
		const result = await this.#db
			.updateTable('temporary_voice_channels')
			.set({ paired_text_channel_id: null })
			.where('guild_id', '=', guildId)
			.where('paired_text_channel_id', '=', textChannelId)
			.executeTakeFirst()
		return result.numUpdatedRows > 0n
	}
}
