import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { decideVoiceCleanup } from './decide_voice_cleanup.ts'
import type { VoiceCleanupInput } from './decide_voice_cleanup.ts'

function build(overrides: Partial<VoiceCleanupInput> = {}): VoiceCleanupInput {
	return {
		voiceChannel: { isVoice: true, memberCount: 2 },
		pairedTextChannelId: null,
		pairedTextExists: false,
		...overrides,
	}
}

describe('decideVoiceCleanup', () => {
	test('garde un vocal occupé', () => {
		assert.equal(decideVoiceCleanup(build()), 'keep')
	})

	test('oublie un vocal disparu ou qui n’est plus un vocal', () => {
		assert.equal(decideVoiceCleanup(build({ voiceChannel: null })), 'forget')
		assert.equal(
			decideVoiceCleanup(build({ voiceChannel: { isVoice: false, memberCount: 0 } })),
			'forget',
		)
	})

	test('supprime un vocal vide', () => {
		assert.equal(
			decideVoiceCleanup(build({ voiceChannel: { isVoice: true, memberCount: 0 } })),
			'delete',
		)
	})

	test('efface l’association quand le salon No-mic a disparu', () => {
		assert.equal(
			decideVoiceCleanup(build({ pairedTextChannelId: 'T', pairedTextExists: false })),
			'clear_pairing',
		)
		assert.equal(
			decideVoiceCleanup(build({ pairedTextChannelId: 'T', pairedTextExists: true })),
			'keep',
		)
	})
})
