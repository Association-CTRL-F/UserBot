import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildDiagnosticEmbeds } from './build_diagnostic_embeds.ts'
import { describeJoinTimeout } from './describe_join_timeout.ts'
import { describeStuckCounts } from './describe_stuck_counts.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'
import { findMissingTemplateKeys } from './find_missing_template_keys.ts'

describe('findMissingTemplateKeys', () => {
	test("liste toutes les clés quand rien n'existe", () => {
		const missing = findMissingTemplateKeys([])
		assert.equal(missing.length, 9)
		assert.ok(missing.includes('ban_scam') && missing.includes('upgradeDescription'))
	})

	test('ignore les clés présentes et les clés inconnues', () => {
		const missing = findMissingTemplateKeys(['ban', 'warn', 'autre'])
		assert.equal(missing.includes('ban'), false)
		assert.equal(missing.includes('warn'), false)
		assert.equal(missing.length, 7)
	})
})

describe('describeStuckCounts', () => {
	test('une seule ligne ok si tout est à zéro', () => {
		const lines = describeStuckCounts([{ label: 'Rappels', count: 0 }])
		assert.deepEqual(
			lines.map((line) => line.status),
			['ok'],
		)
	})

	test('un avertissement par catégorie non vide', () => {
		const lines = describeStuckCounts([
			{ label: 'Rappels', count: 2 },
			{ label: 'Mutes', count: 0 },
			{ label: 'Concours', count: 1 },
		])
		assert.deepEqual(lines, [
			{ status: 'warning', label: 'Rappels : 2' },
			{ status: 'warning', label: 'Concours : 1' },
		])
	})
})

describe('describeJoinTimeout', () => {
	test('affiche la durée interprétée', () => {
		const line = describeJoinTimeout('30m')
		assert.equal(line.status, 'ok')
		assert.match(line.label, /30m \(1800 s\)/)
	})

	test('signale une durée illisible', () => {
		assert.equal(describeJoinTimeout('abc').status, 'error')
	})
})

describe('buildDiagnosticEmbeds', () => {
	test('reste dans les limites de Discord pour un très long diagnostic', () => {
		const lines: DiagnosticLine[] = Array.from({ length: 300 }, (_, index) => ({
			status: 'warning',
			label: `Ligne ${index}`,
			detail: 'x'.repeat(60),
		}))
		const embeds = buildDiagnosticEmbeds(lines, '1.0.0')
		assert.ok(embeds.length > 1)
		const total = embeds.reduce((sum, embed) => sum + (embed.data.description?.length ?? 0), 0)
		assert.ok(total <= 6000)
		assert.ok(embeds.every((embed) => (embed.data.description?.length ?? 0) <= 4096))
	})

	test('un diagnostic court tient dans un seul embed', () => {
		assert.equal(buildDiagnosticEmbeds([{ status: 'ok', label: 'Base' }], '1.0.0').length, 1)
	})
})
