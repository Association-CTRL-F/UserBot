import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeSanitizedNickname } from './compute_sanitized_nickname.ts'

const USER_ID = '123456789012345678'

describe('computeSanitizedNickname', () => {
	test('ne fait rien quand le nom affiché est conforme', () => {
		assert.equal(computeSanitizedNickname('Élodie_42 -x', 'a.b', USER_ID), null)
	})

	test("utilise le nom d'utilisateur quand il est conforme", () => {
		assert.equal(computeSanitizedNickname('🔥 Feu', 'feu_42', USER_ID), 'feu_42')
	})

	test("nettoie le nom d'utilisateur non conforme", () => {
		assert.equal(computeSanitizedNickname('🔥', 'jean.dupont', USER_ID), 'jeandupont')
		assert.equal(
			computeSanitizedNickname('🔥', '  🔥  marie   curie 🔥 ', USER_ID),
			'marie curie',
		)
	})

	test('tronque à 32 caractères sans espace final', () => {
		const result = computeSanitizedNickname('🔥', `${'a'.repeat(31)} b.c`, USER_ID)
		assert.equal(result, 'a'.repeat(31))
	})

	test("retombe sur Membre + 4 derniers chiffres quand il ne reste rien d'exploitable", () => {
		assert.equal(computeSanitizedNickname('🔥', '🔥🔥', USER_ID), 'Membre 5678')
		assert.equal(computeSanitizedNickname('🔥', '.-_.', USER_ID), 'Membre 5678')
	})
})
