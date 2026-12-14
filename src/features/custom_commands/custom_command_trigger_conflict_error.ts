import { UserError } from '../../core/errors/user_error.ts'

/** Un nom ou un alias est déjà utilisé par une autre commande du serveur. */
export class CustomCommandTriggerConflictError extends UserError {
	readonly code = 'E_CUSTOM_COMMAND_TRIGGER_CONFLICT'
	readonly trigger: string

	constructor(trigger: string) {
		super(`**${trigger}** existe déjà comme nom ou alias d'une commande 😕`)
		this.trigger = trigger
	}
}
