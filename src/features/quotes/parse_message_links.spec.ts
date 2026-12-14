import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { MAX_QUOTES_PER_MESSAGE, parseMessageLinks } from './parse_message_links.ts'

const GUILD = '111111111111111111'

function buildLink(messageId: string, options: { guild?: string; host?: string } = {}): string {
	const host = options.host ?? 'discord.com'
	return `https://${host}/channels/${options.guild ?? GUILD}/222222222222222222/${messageId}`
}

describe('parseMessageLinks', () => {
	test("trouve un lien et indique qu'il est seul", () => {
		const result = parseMessageLinks(buildLink('333333333333333333'), GUILD)
		assert.deepEqual(result.links, [
			{ channelId: '222222222222222222', messageId: '333333333333333333' },
		])
		assert.equal(result.onlyLinks, true)
		assert.equal(result.hasIgnoredLinks, false)
	})

	test('accepte canary, ptb, discordapp et les identifiants de 20 chiffres', () => {
		const content = [
			buildLink('333333333333333333', { host: 'canary.discord.com' }),
			buildLink('333333333333333334', { host: 'ptb.discordapp.com' }),
			buildLink('33333333333333333335'),
		].join(' ')
		assert.equal(parseMessageLinks(content, GUILD).links.length, 3)
	})

	test("signale un contenu qui n'est pas seulement des liens", () => {
		const result = parseMessageLinks(`regarde ça ${buildLink('333333333333333333')}`, GUILD)
		assert.equal(result.links.length, 1)
		assert.equal(result.onlyLinks, false)
	})

	test('ignore les liens entre chevrons', () => {
		const result = parseMessageLinks(`<${buildLink('333333333333333333')}>`, GUILD)
		assert.deepEqual(result.links, [])
		assert.equal(result.hasIgnoredLinks, true)
	})

	test("ignore les liens d'un autre serveur", () => {
		const result = parseMessageLinks(
			buildLink('333333333333333333', { guild: '999999999999999999' }),
			GUILD,
		)
		assert.deepEqual(result.links, [])
		assert.equal(result.hasIgnoredLinks, true)
	})

	test('dédoublonne sans compter les doublons comme ignorés', () => {
		const link = buildLink('333333333333333333')
		const result = parseMessageLinks(`${link}\n${link}`, GUILD)
		assert.equal(result.links.length, 1)
		assert.equal(result.hasIgnoredLinks, false)
	})

	test('limite le nombre de citations', () => {
		const content = Array.from({ length: 8 }, (_, index) =>
			buildLink(`33333333333333333${index}`),
		).join(' ')
		const result = parseMessageLinks(content, GUILD)
		assert.equal(result.links.length, MAX_QUOTES_PER_MESSAGE)
		assert.equal(result.hasIgnoredLinks, true)
	})

	test('ne confond pas un contenu vide avec un contenu fait de liens', () => {
		const result = parseMessageLinks('   ', GUILD)
		assert.equal(result.onlyLinks, false)
		assert.deepEqual(result.links, [])
	})
})
