import { z } from 'zod'

/** Détail d'une détection, stocké en JSON dans `spam_reports.explanation`. */
export const spamExplanationSchema = z.object({
	reasons: z.array(z.string()),
	matchedChannelIds: z.array(z.string()),
	messageCount: z.number().int().nonnegative(),
})

export type SpamExplanation = z.infer<typeof spamExplanationSchema>
