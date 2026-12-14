/** La colonne `excluded_user_ids` d'un giveaway ne contient pas une liste d'identifiants. */
export class InvalidExcludedUserIdsError extends Error {
	readonly code = 'E_INVALID_EXCLUDED_USER_IDS'
}
