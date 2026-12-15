import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { guildConfigSchema } from '../../core/config/guild_config_schema.ts'
import type { ChannelAccess } from './channel_access.ts'
import { CHANNEL_SETTING_CHOICES } from './channel_setting_choices.ts'
import { describeAccessProblem } from './describe_access_problem.ts'
import { describeChannelAccess } from './describe_channel_access.ts'
import { describeChannelListAccess } from './describe_channel_list_access.ts'
import { MANAGER_SETTING_CHOICES } from './manager_setting_choices.ts'

const OK: ChannelAccess = { kind: 'visible', missingPermissions: [] }

describe('describeAccessProblem', () => {
	test('aucun problème quand le bot a tout ce qu’il faut', () => {
		assert.equal(describeAccessProblem(OK), null)
	})

	test('distingue salon introuvable et salon caché au bot', () => {
		assert.equal(describeAccessProblem({ kind: 'missing' }), 'introuvable')
		assert.match(describeAccessProblem({ kind: 'hidden' }) ?? '', /invisible pour le bot/)
	})

	test('liste les permissions manquantes', () => {
		assert.equal(
			describeAccessProblem({
				kind: 'visible',
				missingPermissions: ['SendMessages', 'EmbedLinks'],
			}),
			'permissions manquantes : SendMessages, EmbedLinks',
		)
	})
})

describe('describeChannelAccess', () => {
	test('ok avec la mention du salon', () => {
		assert.deepEqual(describeChannelAccess('Salon « Logs »', '42', OK), {
			status: 'ok',
			label: 'Salon « Logs » <#42>',
		})
	})

	test('erreur détaillée pour un salon caché', () => {
		const line = describeChannelAccess('Salon « Logs »', '42', { kind: 'hidden' })
		assert.equal(line.status, 'error')
		assert.match(line.detail ?? '', /invisible/)
	})
})

describe('describeChannelListAccess', () => {
	test('compte les salons utilisables', () => {
		const line = describeChannelListAccess(
			'Liste',
			[
				{ channelId: '1', access: OK },
				{ channelId: '2', access: OK },
			],
			'error',
		)
		assert.deepEqual(line, { status: 'ok', label: 'Liste (2/2)' })
	})

	test('détaille chaque salon en défaut avec la gravité demandée', () => {
		const line = describeChannelListAccess(
			'Liste',
			[
				{ channelId: '1', access: OK },
				{ channelId: '2', access: { kind: 'hidden' } },
				{ channelId: '3', access: { kind: 'missing' } },
			],
			'warning',
		)
		assert.equal(line.status, 'warning')
		assert.equal(line.label, 'Liste (1/3)')
		assert.equal(line.detail, '<#2> invisible pour le bot (ViewChannel) ; <#3> introuvable')
	})
})

describe('couverture du diagnostic', () => {
	const config = guildConfigSchema.parse({ guild: { GUILD_ID: '123456789012345678' } })

	test('chaque salon du schéma est vérifié', () => {
		assert.deepEqual(
			CHANNEL_SETTING_CHOICES.map((choice) => choice.value).sort(),
			Object.keys(config.guild.channels).sort(),
		)
	})

	test('chaque liste de salons du schéma est vérifiée', () => {
		assert.deepEqual(
			MANAGER_SETTING_CHOICES.map((choice) => choice.value).sort(),
			Object.keys(config.guild.managers).sort(),
		)
	})
})
