import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { matchAlerts } from './match_alerts.ts'

function buildAlert(triggerText: string): { readonly triggerText: string } {
	return { triggerText }
}

function matches(content: string, triggerText: string): boolean {
	return matchAlerts(content, [buildAlert(triggerText)]).length === 1
}

describe('matchAlerts', () => {
	test('trouve un mot entier', () => {
		assert.equal(matches('je cherche un serveur linux', 'linux'), true)
	})

	test('ignore la casse', () => {
		assert.equal(matches('Vive LINUX', 'linux'), true)
		assert.equal(matches('vive linux', 'LiNuX'), true)
	})

	test('ignore les accents des deux côtés', () => {
		assert.equal(matches('Un problème de réseau', 'reseau'), true)
		assert.equal(matches('un probleme de reseau', 'réseau'), true)
	})

	test('respecte les frontières de mot', () => {
		assert.equal(matches('linuxien', 'linux'), false)
		assert.equal(matches('gnulinux', 'linux'), false)
		assert.equal(matches('linux_mint', 'linux'), false)
		assert.equal(matches('linux2', 'linux'), false)
	})

	test('accepte la ponctuation comme frontière', () => {
		assert.equal(matches('linux, windows', 'linux'), true)
		assert.equal(matches('(linux)', 'linux'), true)
		assert.equal(matches('linux!', 'linux'), true)
		assert.equal(matches("c'est du linux.", 'linux'), true)
	})

	test("gère un texte d'alerte à plusieurs mots", () => {
		assert.equal(matches('un serveur web nginx ici', 'serveur web'), true)
		assert.equal(matches('un serveur  web', 'serveur web'), false)
	})

	test('traite les caractères spéciaux littéralement', () => {
		assert.equal(matches('du c++ partout', 'c++'), true)
		assert.equal(matches('du c partout', 'c++'), false)
		assert.equal(matches('abc', 'a.c'), false)
	})

	test('gère les émojis', () => {
		assert.equal(matches('super 🔥 ce truc', '🔥'), true)
		assert.equal(matches('a🔥b', '🔥'), false)
		assert.equal(matches('🔥🔥', '🔥'), true)
	})

	test('ignore une alerte vide', () => {
		assert.equal(matches('bonjour', ''), false)
		assert.equal(matches('bonjour', '   '), false)
	})

	test('renvoie uniquement les alertes qui correspondent', () => {
		const alerts = [buildAlert('linux'), buildAlert('windows'), buildAlert('mac')]
		assert.deepEqual(matchAlerts('linux et mac', alerts), [alerts[0], alerts[2]])
	})
})
