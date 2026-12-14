/**
 * Erreur dont le message (une phrase en français) peut être montré tel quel à l'utilisateur.
 * Toute autre erreur est considérée comme interne : elle est journalisée, jamais affichée.
 */
export abstract class UserError extends Error {
	abstract readonly code: string
}
