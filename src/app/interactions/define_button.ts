import type { ButtonHandler } from './component_handler.ts'

export function defineButton(definition: Readonly<ButtonHandler>): ButtonHandler {
	return definition
}
