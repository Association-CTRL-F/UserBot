import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeConfigOrigin } from './describe_config_origin.ts'

describe('describeConfigOrigin', () => {
	test('annonce config.json quand la base est vide', () => {
		assert.match(describeConfigOrigin({ kind: 'file' }), /lue dans config\.json/)
	})

	test("donne l'auteur, la date et les clés différentes du fichier", () => {
		const text = describeConfigOrigin({
			kind: 'database',
			updatedBy: '123456789012345678',
			updatedAt: new Date(0),
			differsFromFile: ['guild.channels.REPORT_CHANNEL_ID', 'timezone'],
		})
		assert.match(
			text,
			/\*\*en base\*\*, enregistrée par \/setup par <@123456789012345678> <t:0:R>/,
		)
		assert.match(
			text,
			/Valeurs différentes de config\.json \(2\) :\n- `guild\.channels\.REPORT_CHANNEL_ID`\n- `timezone`/,
		)
	})

	test('signale une configuration en base identique au fichier', () => {
		const text = describeConfigOrigin({
			kind: 'database',
			updatedBy: null,
			updatedAt: new Date(0),
			differsFromFile: [],
		})
		assert.match(text, /identique à config\.json/)
	})
})
