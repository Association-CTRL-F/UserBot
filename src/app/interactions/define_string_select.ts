import type { StringSelectHandler } from './component_handler.ts'

export function defineStringSelect(definition: Readonly<StringSelectHandler>): StringSelectHandler {
	return definition
}
