import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeStaffRoleChanges } from './compute_staff_role_changes.ts'

const STAFF = ['editeurs', 'modo', 'certif']

describe('computeStaffRoleChanges', () => {
	test('ajoute les rôles manquants et retire ceux qui ne sont plus choisis', () => {
		const changes = computeStaffRoleChanges(STAFF, new Set(['editeurs', 'autre']), ['modo'])
		assert.deepEqual(changes, { toAdd: ['modo'], toRemove: ['editeurs'] })
	})

	test('ne touche pas aux rôles déjà conformes ni aux rôles hors staff', () => {
		const changes = computeStaffRoleChanges(STAFF, new Set(['modo', 'autre']), ['modo'])
		assert.deepEqual(changes, { toAdd: [], toRemove: [] })
	})

	test('ignore une valeur qui ne serait pas un rôle staff', () => {
		const changes = computeStaffRoleChanges(STAFF, new Set(), ['modo', 'admin', 'modo'])
		assert.deepEqual(changes, { toAdd: ['modo'], toRemove: [] })
	})
})
