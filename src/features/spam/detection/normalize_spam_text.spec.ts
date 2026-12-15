import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { normalizeSpamText } from './normalize_spam_text.ts'

// Attendus enregistrés depuis l'ancienne implémentation JavaScript (dossier legacy/, supprimé après la bascule, voir l'historique git).
const cases: readonly (readonly [input: string, expected: string])[] = [
	['  Héllo   WORLD  ', 'hello world'],
	['Écoute ça: https://exemple.com/page?x=1 et www.test.fr', 'ecoute ca <url> et <url>'],
	['discord.gg/AbCdEf et discord.com/invite/XyZ-12', '<invite> et <invite>'],
	[
		'<@123456789012345678> <@!123456789012345678> <#123456789012345678> <@&123456789012345678>',
		'<mention> <mention> <channel> <role>',
	],
	['zero\u200bwidth\u200djoiner\ufeff', 'zerowidthjoiner'],
	['```code``` après', 'code apres'],
	['Emoji 🔥 et ponctuation !!! ??? ...', 'emoji et ponctuation'],
	['tab\tet\nnouvelle ligne', 'tab et nouvelle ligne'],
	['Ça va très bien, merci à toi ñ ü ç', 'ca va tres bien merci a toi n u c'],
	['underscore_tiret-ok <balise>', 'underscore_tiret-ok <balise>'],
	['', ''],
	['mail me at foo@bar.com please', 'mail me at foo <url> please'],
	['ＦＵＬＬＷＩＤＴＨ ｔｅｘｔ', 'ｆｕｌｌｗｉｄｔｈ ｔｅｘｔ'],
	['a.b.c.d fichier.exe v1.2.3', 'a b c d <url> v1 2 3'],
]

describe('normalizeSpamText', () => {
	for (const [input, expected] of cases) {
		test(`normalise ${JSON.stringify(input)}`, () => {
			assert.equal(normalizeSpamText(input), expected)
		})
	}

	test('la valeur par défaut est une chaîne vide', () => {
		assert.equal(normalizeSpamText(), '')
	})
})
