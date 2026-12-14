import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { PermissionFlagsBits } from 'discord.js'
import { canHandleSpamAction } from './can_handle_spam_action.ts'
import { SPAM_ACTIONS } from './spam_action.ts'

function permissionsOf(...granted: readonly bigint[]): {
	readonly has: (permission: bigint) => boolean
} {
	return { has: (permission) => granted.includes(permission) }
}

describe('canHandleSpamAction', () => {
	test('ban exige BanMembers', () => {
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.BanMembers), 'ban'),
			true,
		)
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.ModerateMembers), 'ban'),
			false,
		)
	})

	test('lift accepte ModerateMembers ou ManageRoles', () => {
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.ModerateMembers), 'lift'),
			true,
		)
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.ManageRoles), 'lift'),
			true,
		)
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.BanMembers), 'lift'),
			false,
		)
	})

	test('keep exige ManageMessages', () => {
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.ManageMessages), 'keep'),
			true,
		)
		assert.equal(
			canHandleSpamAction(permissionsOf(PermissionFlagsBits.ManageRoles), 'keep'),
			false,
		)
	})

	test('l’administrateur peut tout faire, sans permission aucune on ne peut rien faire', () => {
		for (const action of SPAM_ACTIONS) {
			assert.equal(
				canHandleSpamAction(permissionsOf(PermissionFlagsBits.Administrator), action),
				true,
			)
			assert.equal(canHandleSpamAction(permissionsOf(), action), false)
		}
	})
})
