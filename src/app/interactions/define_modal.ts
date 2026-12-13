import type { ModalHandler } from './component_handler.ts'

export function defineModal(definition: Readonly<ModalHandler>): ModalHandler {
	return definition
}
