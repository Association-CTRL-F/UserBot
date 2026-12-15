import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { PermissionFlagsBits } from 'discord.js'
import { canHandleSpamAction } from './can_handle_spam_action.ts'

function permissionsOf(...granted: readonly bigint[]): {
	readonly has: (permission: bigint) => boolean
} {
	return { has: (permission) => granted.includes(permission) }
}

describe('canHandleSpamAction', () => {
	test('une seule permission de modération suffit', () => {
		for (const permission of [
			PermissionFlagsBits.Administrator,
			PermissionFlagsBits.BanMembers,
			PermissionFlagsBits.ModerateMembers,
			PermissionFlagsBits.ManageMessages,
		]) {
			assert.equal(canHandleSpamAction(permissionsOf(permission)), true)
		}
	})

	test('sans permission de modération on ne peut rien faire', () => {
		assert.equal(canHandleSpamAction(permissionsOf()), false)
		assert.equal(canHandleSpamAction(permissionsOf(PermissionFlagsBits.ManageRoles)), false)
	})
})
