import { UserError } from '../../core/errors/user_error.ts'

/** Calcul refusé, invalide ou trop long : le message peut être montré tel quel. */
export class CalculatorError extends UserError {
	readonly code = 'E_CALCULATOR'
}
