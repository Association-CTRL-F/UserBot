import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateSafely } from '../src/services/calculatorService.js'

test('calcul isolé valide', async () => {
	assert.equal(await calculateSafely('2 + 3 * 4'), '14')
})

test('calcul trop long refusé', async () => {
	await assert.rejects(() => calculateSafely('1+'.repeat(101) + '1'), /200 caractères/)
})

test('fonction sensible refusée', async () => {
	await assert.rejects(() => calculateSafely('import(1)'), /interdite/)
})
