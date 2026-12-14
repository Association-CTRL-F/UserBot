/** Jeu de caractères autorisé dans un pseudo (règle de modération historique). */
const VALID_NAME = /^[A-Za-zÀ-ÖØ-öø-ÿ0-9 _-]+$/u
const INVALID_CHARACTERS = /[^A-Za-zÀ-ÖØ-öø-ÿ0-9 _-]+/gu
const HAS_ALPHANUMERIC = /[A-Za-zÀ-ÖØ-öø-ÿ0-9]/u
const MAX_NICKNAME_LENGTH = 32

/**
 * Pseudo à appliquer à un membre dont le nom affiché n'est pas conforme, ou `null` s'il n'y a rien
 * à faire. Priorité : nom d'utilisateur s'il est conforme, sinon ce nom nettoyé de ses caractères
 * interdits (1 à 32 caractères avec au moins une lettre ou un chiffre), sinon `Membre 1234`
 * construit avec les 4 derniers chiffres de l'identifiant.
 */
export function computeSanitizedNickname(
	displayName: string,
	username: string,
	userId: string,
): string | null {
	if (VALID_NAME.test(displayName)) {
		return null
	}
	if (VALID_NAME.test(username) && username.length <= MAX_NICKNAME_LENGTH) {
		return username
	}
	const cleaned = username
		.replace(INVALID_CHARACTERS, '')
		.replace(/\s+/gu, ' ')
		.trim()
		.slice(0, MAX_NICKNAME_LENGTH)
		.trim()
	if (HAS_ALPHANUMERIC.test(cleaned)) {
		return cleaned
	}
	return `Membre ${userId.slice(-4)}`
}
