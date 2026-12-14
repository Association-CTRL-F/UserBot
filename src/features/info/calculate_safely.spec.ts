import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { CalculatorError } from './calculator_error.ts'
import { calculateSafely } from './calculate_safely.ts'

describe('calculateSafely', () => {
	test('calcul isolé valide', async () => {
		assert.equal(await calculateSafely('2 + 3 * 4'), '14')
	})

	test('calcul trop long refusé', async () => {
		await assert.rejects(calculateSafely(`${'1+'.repeat(101)}1`), /200 caractères/)
	})

	test('fonction sensible refusée', async () => {
		await assert.rejects(calculateSafely('import(1)'), /interdite/)
	})

	test('caractères non autorisés refusés', async () => {
		await assert.rejects(calculateSafely('"a" + `b`'), CalculatorError)
	})

	test('expression invalide : erreur de mathjs relayée', async () => {
		await assert.rejects(calculateSafely('2 +'), CalculatorError)
	})

	test('dépassement de durée interrompu', async () => {
		await assert.rejects(
			// ~140 ms de calcul réel une fois mathjs chargé : toujours au-delà d'1 ms.
			calculateSafely('sum(ones(3000,3000))', { timeoutMs: 1 }),
			CalculatorError,
		)
	})
})
