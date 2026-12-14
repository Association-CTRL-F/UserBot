import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction, ModalSubmitInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { AffiliateError } from './affiliate_error.ts'
import { ApiKeyRepository } from './api_key_repository.ts'
import { createAffiliateLinks } from './create_affiliate_links.ts'
import { createShortUrl } from './create_short_url.ts'
import { formatAffiliateReplies } from './format_affiliate_replies.ts'

/** Chemin commun de `/affiliate simple` et du formulaire `/affiliate multi` (réponses éphémères). */
export async function runAffiliate(
	interaction: ChatInputCommandInteraction<'cached'> | ModalSubmitInteraction<'cached'>,
	context: AppContext,
	longUrls: readonly string[],
): Promise<void> {
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	let messages: readonly string[]
	try {
		const results = await createAffiliateLinks({
			discordId: interaction.user.id,
			longUrls,
			keys: new ApiKeyRepository(context.db.urlsApi),
			shorten: (longUrl, apiKey) => createShortUrl({ longUrl, apiKey }),
		})
		messages = formatAffiliateReplies(results)
	} catch (error) {
		if (error instanceof AffiliateError) {
			await interaction.editReply({ content: error.message })
			return
		}
		await interaction.deleteReply().catch(() => null)
		throw error
	}

	const [first = 'Aucun lien valide fourni 😕', ...others] = messages
	await interaction.editReply({ content: first })
	for (const content of others) {
		await interaction.followUp({ content, flags: MessageFlags.Ephemeral })
	}
}
