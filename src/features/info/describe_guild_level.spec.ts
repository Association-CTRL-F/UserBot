import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeGuildLevel } from './describe_guild_level.ts'

describe('describeGuildLevel', () => {
	test('traduit les niveaux connus', () => {
		assert.equal(describeGuildLevel('boost', 2), 'Niveau 2')
		assert.equal(describeGuildLevel('mfa', 1), 'Activé')
		assert.equal(
			describeGuildLevel('verification', 4),
			'Très élevé : numéro de téléphone vérifié',
		)
	})

	test('niveau inconnu', () => {
		assert.equal(describeGuildLevel('boost', 9), 'Inconnu')
	})
})
