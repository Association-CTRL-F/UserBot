import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildProofFileName } from './build_proof_file_name.ts'

describe('buildProofFileName', () => {
	test('conserve l’extension en minuscules', () => {
		assert.equal(buildProofFileName('Capture d’écran (1).PNG'), 'preuve.png')
	})

	test('sans extension, donne un nom simple', () => {
		assert.equal(buildProofFileName('capture'), 'preuve')
	})
})
