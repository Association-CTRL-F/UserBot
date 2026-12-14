import { z } from 'zod'

/** Données de la tâche `slowmode_end` : le délai posé, pour ne pas écraser un réglage fait depuis. */
export const slowmodeEndPayloadSchema = z.object({
	rateLimitPerUser: z.number().int().min(1),
})
