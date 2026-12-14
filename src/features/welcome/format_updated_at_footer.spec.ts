import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatUpdatedAtFooter } from './format_updated_at_footer.ts'

describe('formatUpdatedAtFooter', () => {
	test('utilise la date la plus récente', () => {
		assert.equal(
			formatUpdatedAtFooter(
				[new Date('2024-08-20T10:00:00Z'), null, new Date('2025-01-05T10:00:00Z')],
				'Europe/Paris',
			),
			'Mis à jour le 5 janvier 2025',
		)
	})

	test('respecte le fuseau horaire', () => {
		const date = new Date('2024-08-20T23:30:00Z')
		assert.equal(formatUpdatedAtFooter([date], 'Europe/Paris'), 'Mis à jour le 21 août 2024')
		assert.equal(formatUpdatedAtFooter([date], 'UTC'), 'Mis à jour le 20 août 2024')
	})

	test('aucune date, aucun pied de page', () => {
		assert.equal(formatUpdatedAtFooter([null], 'UTC'), null)
		assert.equal(formatUpdatedAtFooter([], 'UTC'), null)
	})
})
