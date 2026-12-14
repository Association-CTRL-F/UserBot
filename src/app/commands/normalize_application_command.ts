import { z } from 'zod'

/** Option de commande réduite à ce qui change son comportement, valeurs par défaut de Discord appliquées. */
export type NormalizedOption = {
	readonly type: number
	readonly name: string
	readonly description: string
	readonly required: boolean
	readonly autocomplete: boolean
	readonly choices: readonly { readonly name: string; readonly value: string | number }[]
	readonly channel_types: readonly number[]
	readonly min_value: number | null
	readonly max_value: number | null
	readonly min_length: number | null
	readonly max_length: number | null
	readonly options: readonly NormalizedOption[]
}

export type NormalizedCommand = {
	readonly type: number
	readonly name: string
	readonly description: string
	readonly default_member_permissions: string | null
	readonly contexts: readonly number[] | null
	readonly options: readonly NormalizedOption[]
}

const sortedNumbers = z
	.array(z.number())
	.transform((values) => [...values].sort((left, right) => left - right))

const optionSchema: z.ZodType<NormalizedOption> = z.lazy(() =>
	z.object({
		type: z.number(),
		name: z.string(),
		description: z.string().default(''),
		required: z.boolean().default(false),
		autocomplete: z.boolean().default(false),
		choices: z
			.array(z.object({ name: z.string(), value: z.union([z.string(), z.number()]) }))
			.default([]),
		channel_types: sortedNumbers.default([]),
		min_value: z.number().nullable().default(null),
		max_value: z.number().nullable().default(null),
		min_length: z.number().nullable().default(null),
		max_length: z.number().nullable().default(null),
		options: z.array(optionSchema).default([]),
	}),
)

const commandSchema = z.object({
	// Une commande slash peut omettre son type : 1 (CHAT_INPUT) est la valeur par défaut de Discord.
	type: z.number().default(1),
	name: z.string(),
	description: z.string().default(''),
	default_member_permissions: z.string().nullable().default(null),
	contexts: sortedNumbers.nullable().default(null),
	options: z.array(optionSchema).default([]),
})

/**
 * Réduit une commande (JSON d'un builder ou réponse de l'API Discord) à ce qui compte pour
 * savoir si elle doit être republiée : les champs ajoutés par Discord (id, version, nsfw,
 * localisations…) sont ignorés. Lève si la forme est inattendue.
 */
export function normalizeApplicationCommand(raw: unknown): NormalizedCommand {
	return commandSchema.parse(raw)
}
