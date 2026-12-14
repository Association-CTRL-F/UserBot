import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildSpamActionRow } from './build_spam_action_row.ts'

describe('buildSpamActionRow', () => {
	test('conserve les customIds historiques spam-action:<action>:<reportId>', () => {
		const row = buildSpamActionRow('123456789012345678-1700000000000').toJSON()
		const customIds = row.components.map((component) =>
			'custom_id' in component ? component.custom_id : null,
		)
		assert.deepEqual(customIds, [
			'spam-action:ban:123456789012345678-1700000000000',
			'spam-action:lift:123456789012345678-1700000000000',
			'spam-action:keep:123456789012345678-1700000000000',
		])
	})

	test('libellés des boutons', () => {
		const labels = buildSpamActionRow('1-2')
			.toJSON()
			.components.map((component) => ('label' in component ? component.label : null))
		assert.deepEqual(labels, ['Ban', 'Retirer la sanction', 'Conserver la sanction'])
	})
})
