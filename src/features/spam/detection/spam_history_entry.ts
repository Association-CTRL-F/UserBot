import type { SpamPayload } from './spam_payload.ts'

/** Un message récent d'un membre, réduit à ce qui sert à la détection (jamais l'objet Message). */
export type SpamHistoryEntry = {
	readonly messageId: string
	readonly channelId: string
	readonly createdTimestamp: number
	readonly payload: SpamPayload
}
