import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCommandDetailEmbed } from './build_command_detail_embed.ts'
import type { CustomCommand } from './custom_command.ts'

function build(overrides: Partial<CustomCommand> = {}): CustomCommand {
	return {
		id: '1',
		name: 'regles',
		isActive: true,
		content: 'Contenu',
		buttonLabel: null,
		buttonUrl: null,
		triggers: ['regles'],
		createdBy: '1',
		createdAt: new Date(0),
		updatedBy: null,
		updatedAt: null,
		useCount: 3,
		...overrides,
	}
}

describe('buildCommandDetailEmbed', () => {
	test('plafonne chaque champ à 1024 caractères, même avec un contenu de 4000', () => {
		const embed = buildCommandDetailEmbed(
			build({
				content: '`'.repeat(4000),
				triggers: ['regles', ...Array.from({ length: 200 }, (_, index) => `alias${index}`)],
				buttonUrl: `https://exemple.com/${'a'.repeat(2000)}`,
			}),
			{ creatorTag: null, editorTag: null },
		)
		for (const field of embed.data.fields ?? []) {
			assert.ok(field.value.length <= 1024, `${field.name} : ${field.value.length}`)
		}
	})

	test("n'ajoute le champ alias que s'il y en a", () => {
		const names = (command: CustomCommand): (string | undefined)[] =>
			(
				buildCommandDetailEmbed(command, { creatorTag: null, editorTag: null }).data
					.fields ?? []
			).map((field) => field.name)
		assert.ok(!names(build()).includes('Alias'))
		assert.ok(names(build({ triggers: ['regles', 'aide'] })).includes('Alias'))
	})

	test("mentionne l'auteur et le dernier éditeur quand ils sont connus", () => {
		const embed = buildCommandDetailEmbed(build({ updatedAt: new Date(1000) }), {
			creatorTag: 'alice',
			editorTag: 'bob',
		})
		const history = embed.data.fields?.find((field) => field.name === 'Historique')?.value
		assert.match(history ?? '', /Créée par alice/)
		assert.match(history ?? '', /Dernière modification par bob/)
		assert.match(history ?? '', /Utilisée 3 fois/)
	})
})
