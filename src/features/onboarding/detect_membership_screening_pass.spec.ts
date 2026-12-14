import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { detectMembershipScreeningPass } from './detect_membership_screening_pass.ts'
import type { MembershipScreeningInput } from './detect_membership_screening_pass.ts'

const NOW = new Date('2026-01-10T12:00:00Z')

function input(overrides: Partial<MembershipScreeningInput> = {}): MembershipScreeningInput {
	return {
		oldMemberPartial: false,
		oldPending: true,
		newPending: false,
		newHasMemberRole: false,
		joinedAt: new Date('2026-01-10T11:00:00Z'),
		now: NOW,
		...overrides,
	}
}

describe('detectMembershipScreeningPass', () => {
	test('détecte la transition classique', () => {
		assert.equal(detectMembershipScreeningPass(input()), true)
	})

	test('détecte la transition avec un ancien membre partiel récent', () => {
		assert.equal(
			detectMembershipScreeningPass(input({ oldMemberPartial: true, oldPending: null })),
			true,
		)
	})

	test('refuse un ancien membre partiel arrivé il y a plus de 7 jours', () => {
		const joinedAt = new Date('2025-12-01T00:00:00Z')
		assert.equal(
			detectMembershipScreeningPass(
				input({ oldMemberPartial: true, oldPending: null, joinedAt }),
			),
			false,
		)
	})

	test("refuse sans date d'arrivée avec un ancien membre partiel", () => {
		assert.equal(
			detectMembershipScreeningPass(
				input({ oldMemberPartial: true, oldPending: null, joinedAt: null }),
			),
			false,
		)
	})

	test('refuse quand le membre est encore en attente ou a déjà le rôle membre', () => {
		assert.equal(detectMembershipScreeningPass(input({ newPending: true })), false)
		assert.equal(detectMembershipScreeningPass(input({ newHasMemberRole: true })), false)
	})

	test("refuse quand l'ancien membre complet n'était pas en attente", () => {
		assert.equal(detectMembershipScreeningPass(input({ oldPending: false })), false)
	})
})
