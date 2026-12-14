import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ensureTargetHierarchy } from './ensure_target_hierarchy.ts'
import type { TargetHierarchyInput } from './ensure_target_hierarchy.ts'

function buildInput(overrides: Partial<TargetHierarchyInput> = {}): TargetHierarchyInput {
	return {
		moderatorId: 'moderator',
		guildOwnerId: 'owner',
		moderatorHighestRolePosition: 10,
		target: { id: 'target', highestRolePosition: 5 },
		...overrides,
	}
}

describe('ensureTargetHierarchy', () => {
	test('autorise une cible absente du serveur', () => {
		assert.deepEqual(ensureTargetHierarchy(buildInput({ target: null })), { allowed: true })
	})

	test('autorise une cible de rang inférieur', () => {
		assert.deepEqual(ensureTargetHierarchy(buildInput()), { allowed: true })
	})

	test('refuse de se cibler soi-même', () => {
		const result = ensureTargetHierarchy(
			buildInput({ target: { id: 'moderator', highestRolePosition: 1 } }),
		)
		assert.deepEqual(result, { allowed: false, reason: 'Tu ne peux pas te cibler toi-même.' })
	})

	test('refuse de cibler le propriétaire, même pour un rang supérieur', () => {
		const result = ensureTargetHierarchy(
			buildInput({ target: { id: 'owner', highestRolePosition: 1 } }),
		)
		assert.equal(result.allowed, false)
	})

	test('refuse un rôle supérieur ou égal', () => {
		for (const highestRolePosition of [10, 11]) {
			const result = ensureTargetHierarchy(
				buildInput({ target: { id: 'target', highestRolePosition } }),
			)
			assert.equal(result.allowed, false)
		}
	})

	test('le propriétaire peut cibler un rôle supérieur ou égal', () => {
		const result = ensureTargetHierarchy(
			buildInput({
				moderatorId: 'owner',
				moderatorHighestRolePosition: 1,
				target: { id: 'target', highestRolePosition: 50 },
			}),
		)
		assert.deepEqual(result, { allowed: true })
	})
})
