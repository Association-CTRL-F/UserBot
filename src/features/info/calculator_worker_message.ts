import { z } from 'zod'

/**
 * Messages du worker : `ready` une fois mathjs chargé (le chargement n'entre pas dans le délai
 * du calcul), puis le résultat ou un message d'erreur.
 */
export const calculatorWorkerMessageSchema = z.union([
	z.object({ ready: z.literal(true) }),
	z.object({ ok: z.literal(true), output: z.string() }),
	z.object({ ok: z.literal(false), error: z.string() }),
])
