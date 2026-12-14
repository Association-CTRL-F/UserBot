import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { getPageSlice } from './get_page_slice.ts'

const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

describe('getPageSlice', () => {
	test('découpe en pages de la taille demandée', () => {
		assert.deepEqual(getPageSlice(items, 1, 5), {
			items: [1, 2, 3, 4, 5],
			page: 1,
			totalPages: 3,
		})
		assert.deepEqual(getPageSlice(items, 3, 5), { items: [11, 12], page: 3, totalPages: 3 })
	})

	test('ramène une page hors bornes dans les bornes', () => {
		assert.equal(getPageSlice(items, 0, 5).page, 1)
		assert.equal(getPageSlice(items, 99, 5).page, 3)
	})

	test('une liste vide donne une page vide', () => {
		assert.deepEqual(getPageSlice([], 1, 5), { items: [], page: 1, totalPages: 1 })
	})

	test('une liste exactement pleine ne crée pas de page en trop', () => {
		assert.equal(getPageSlice([1, 2, 3, 4, 5], 1, 5).totalPages, 1)
	})
})
