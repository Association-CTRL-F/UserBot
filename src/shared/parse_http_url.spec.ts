import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseHttpUrl } from './parse_http_url.ts'

describe('parseHttpUrl', () => {
	test('accepte http et https', () => {
		assert.equal(parseHttpUrl('https://exemple.fr/a?b=1')?.hostname, 'exemple.fr')
		assert.equal(parseHttpUrl('http://exemple.fr')?.protocol, 'http:')
	})

	test('refuse les autres protocoles', () => {
		assert.equal(parseHttpUrl('javascript:alert(1)'), null)
		assert.equal(parseHttpUrl('ftp://exemple.fr'), null)
		assert.equal(parseHttpUrl('file:///etc/passwd'), null)
	})

	test('refuse les textes qui ne sont pas des adresses', () => {
		assert.equal(parseHttpUrl('pas une url'), null)
		assert.equal(parseHttpUrl(''), null)
		assert.equal(parseHttpUrl('exemple.fr'), null)
	})
})
