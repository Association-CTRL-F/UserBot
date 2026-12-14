export type CustomCommand = {
	readonly id: string
	readonly name: string
	readonly isActive: boolean
	readonly content: string
	readonly buttonLabel: string | null
	readonly buttonUrl: string | null
	/** Nom principal et alias, en minuscules. */
	readonly triggers: readonly string[]
	readonly createdBy: string
	readonly createdAt: Date
	readonly updatedBy: string | null
	readonly updatedAt: Date | null
	readonly useCount: number
}
