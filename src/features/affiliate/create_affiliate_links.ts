import { parseHttpUrl } from '../../shared/parse_http_url.ts'
import { AffiliateError } from './affiliate_error.ts'
import type { AffiliateLinkResult } from './affiliate_link_result.ts'
import type { ApiKeyRepository } from './api_key_repository.ts'
import { parseKeyPermissions } from './parse_key_permissions.ts'

const MAX_AFFILIATE_LINKS = 10

type CreateAffiliateLinksInput = {
	readonly discordId: string
	readonly longUrls: readonly string[]
	readonly keys: Pick<ApiKeyRepository, 'findByDiscordId'>
	readonly shorten: (longUrl: string, apiKey: string) => Promise<string>
}

/**
 * Service unique de `/affiliate simple` et `/affiliate multi` : vérifie l'accès du membre,
 * valide chaque lien (http/https) puis les traite un par un. Un échec sur un lien n'empêche pas
 * les suivants ; l'accès refusé ou un nombre de liens excessif lèvent `AffiliateError`.
 */
export async function createAffiliateLinks(
	input: Readonly<CreateAffiliateLinksInput>,
): Promise<readonly AffiliateLinkResult[]> {
	if (input.longUrls.length === 0) {
		throw new AffiliateError('Aucun lien valide fourni 😕')
	}
	if (input.longUrls.length > MAX_AFFILIATE_LINKS) {
		throw new AffiliateError(
			`Tu ne peux pas affilier plus de ${MAX_AFFILIATE_LINKS} liens à la fois 😕`,
		)
	}

	const key = await input.keys.findByDiscordId(input.discordId)
	if (key === null) {
		throw new AffiliateError("Tu n'es pas autorisé à utiliser ce service 😬")
	}
	const permissions = parseKeyPermissions(key.rawPermissions)
	if (permissions === null) {
		throw new AffiliateError('Les permissions du compte sont invalides 😕')
	}
	if (!permissions.includes('CREATE_URL')) {
		throw new AffiliateError("Tu n'es pas autorisé à créer des liens 😬")
	}

	const results: AffiliateLinkResult[] = []
	for (const longUrl of input.longUrls) {
		if (parseHttpUrl(longUrl) === null) {
			results.push({ ok: false, longUrl, reason: 'URL invalide (http ou https attendu)' })
			continue
		}
		try {
			results.push({ ok: true, longUrl, shortUrl: await input.shorten(longUrl, key.key) })
		} catch (error) {
			if (!(error instanceof AffiliateError)) {
				throw error
			}
			results.push({ ok: false, longUrl, reason: error.message })
		}
	}
	return results
}
