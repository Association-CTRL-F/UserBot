import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatMemberHistory } from './format_member_history.ts'

test('formatMemberHistory distingue bannissements et demandes de levée', () => {
	assert.equal(
		formatMemberHistory({ warnings: 2, bans: 1, unbanRequests: 3 }),
		"Nombre d'avertissement(s) : 2\nA déjà été banni : 1 fois\nDemande(s) de levée de bannissement : 3",
	)
})
