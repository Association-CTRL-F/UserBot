/** Heuristique : le mot ressemble à une suite de caractères aléatoires (identifiant, mélange lettres/chiffres…). */
export function isLikelyRandomToken(token: string): boolean {
	const clean = token.replace(/[^\p{L}\p{N}_-]/gu, '')

	if (clean.length < 5) {
		return false
	}

	const hasLetter = /\p{L}/u.test(clean)
	const hasDigit = /\p{N}/u.test(clean)
	const onlyLetters = /^[\p{L}]+$/u.test(clean)

	const uniqueChars = new Set(Array.from(clean)).size
	const uniqueRatio = uniqueChars / clean.length

	const vowels = clean.match(/[aeiouy]/gi)?.length ?? 0
	const vowelRatio = vowels / clean.length

	if (hasLetter && hasDigit) {
		return true
	}
	if (onlyLetters && vowelRatio <= 0.15) {
		return true
	}
	if (clean.length >= 8 && uniqueRatio >= 0.7 && vowelRatio <= 0.35) {
		return true
	}
	return clean.length >= 12 && uniqueRatio >= 0.75
}
