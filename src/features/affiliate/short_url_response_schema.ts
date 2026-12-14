import { z } from 'zod'

/** Réponse de `POST /api/urls` : seuls les champs utilisés sont déclarés. */
export const shortUrlResponseSchema = z.object({
	status_message: z.string().nullish(),
	data: z.object({ short_url: z.string().min(1) }).nullish(),
})
