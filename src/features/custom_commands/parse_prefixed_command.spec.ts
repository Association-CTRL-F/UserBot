import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parsePrefixedCommand } from './parse_prefixed_command.ts'

describe('parsePrefixedCommand', () => {
	test('extrait le nom en minuscules', () => {
		assert.deepEqual(parsePrefixedCommand('!Regles', '!'), { name: 'regles', args: '' })
	})

	test('extrait les arguments', () => {
		assert.deepEqual(parsePrefixedCommand('!aide  un deux', '!'), {
			name: 'aide',
			args: 'un deux',
		})
	})

	test('ignore un message sans préfixe', () => {
		assert.equal(parsePrefixedCommand('aide', '!'), null)
	})

	test("ignore un préfixe seul ou suivi d'un nom invalide", () => {
		assert.equal(parsePrefixedCommand('!', '!'), null)
		assert.equal(parsePrefixedCommand('! aide', '!'), null)
		assert.equal(parsePrefixedCommand('!ai-de', '!'), null)
	})

	test('échappe les caractères spéciaux du préfixe', () => {
		assert.deepEqual(parsePrefixedCommand('$$cmd x', '$$'), { name: 'cmd', args: 'x' })
		assert.equal(parsePrefixedCommand('abcmd', '.*'), null)
	})
})
