export type ParsedCustomId = {
	readonly prefix: string
	readonly args: readonly string[]
}

export function parseCustomId(customId: string): ParsedCustomId {
	const [prefix = '', ...args] = customId.split(':')
	return { prefix, args }
}
