import { CalculatorError } from './calculator_error.ts'

const MAX_LENGTH = 200
const ALLOWED_EXPRESSION = /^[0-9A-Za-z_+\-*/%^().,\s[\]]+$/
const BLOCKED_TOKENS =
	/\b(import|createUnit|evaluate|parse|simplify|derivative|resolve|map|forEach|concat|range)\b/i

/** Refuse (CalculatorError) une expression trop longue, aux caractères non autorisés ou à la fonction sensible. */
export function validateExpression(expression: string): void {
	if (expression.length < 1 || expression.length > MAX_LENGTH) {
		throw new CalculatorError(`Le calcul doit contenir entre 1 et ${MAX_LENGTH} caractères`)
	}
	if (!ALLOWED_EXPRESSION.test(expression) || BLOCKED_TOKENS.test(expression)) {
		throw new CalculatorError('Le calcul contient une syntaxe interdite')
	}
}
