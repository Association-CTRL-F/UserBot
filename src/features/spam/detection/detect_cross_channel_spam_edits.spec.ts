import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { detectCrossChannelSpam } from './detect_cross_channel_spam.ts'
import type { SpamHistoryEntry } from './spam_history_entry.ts'
import { createSpamPayload } from './spam_payload_factory.ts'

const BASE_TIMESTAMP = 1_000_000
const SCAM = 'Free 2500$ giveaway, claim your reward now on the official website before it expires'

function entry(messageId: string, channelId: string, atSeconds: number, text: string) {
	return {
		messageId,
		channelId,
		createdTimestamp: BASE_TIMESTAMP + atSeconds * 1000,
		payload: createSpamPayload({ text }),
	}
}

function replay(entries: readonly SpamHistoryEntry[]) {
	let history: readonly SpamHistoryEntry[] = []
	return entries.map((current) => {
		const outcome = detectCrossChannelSpam(history, current)
		history = outcome.history
		return outcome
	})
}

describe('detectCrossChannelSpam (messages modifiés)', () => {
	test('trois messages anodins modifiés en arnaque dans trois salons sont détectés', () => {
		const outcomes = replay([
			entry('m1', 'c1', 0, 'Bonjour à tous, quelqu’un connaît un bon écran 27 pouces ?'),
			entry('m2', 'c2', 5, 'Merci pour vos conseils sur le refroidissement du processeur'),
			entry('m3', 'c3', 10, 'Est-ce que ma carte mère supporte la DDR5 à 6000 MHz ?'),
			entry('m1', 'c1', 90, SCAM),
			entry('m2', 'c2', 95, SCAM),
			entry('m3', 'c3', 100, SCAM),
		])

		assert.deepEqual(
			outcomes.map((outcome) => outcome.detection === null),
			[true, true, true, true, true, false],
		)
		const detection = outcomes.at(-1)?.detection
		assert.ok(detection)
		assert.deepEqual(
			detection.entries.map((spam) => spam.messageId),
			['m1', 'm2', 'm3'],
		)
		assert.deepEqual(detection.channelIds, ['c1', 'c2', 'c3'])
	})

	test('un message modifié remplace sa version précédente dans l’historique', () => {
		const outcomes = replay([
			entry('m1', 'c1', 0, 'Premier message sans rapport avec la suite'),
			entry('m1', 'c1', 30, SCAM),
			entry('m1', 'c1', 60, SCAM),
		])
		assert.deepEqual(
			outcomes.at(-1)?.history.map((spam) => spam.messageId),
			['m1'],
		)
	})

	test('modifier trois fois le même message ne déclenche rien', () => {
		const outcomes = replay([
			entry('m1', 'c1', 0, SCAM),
			entry('m1', 'c1', 10, SCAM),
			entry('m1', 'c1', 20, SCAM),
		])
		assert.ok(outcomes.every((outcome) => outcome.detection === null))
	})
})
