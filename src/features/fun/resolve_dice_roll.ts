export type DiceRoll =
	{ readonly kind: 'face'; readonly face: number } | { readonly kind: 'surprise' }

/** Lancer de dé : `face` de 1 à 6 ; `surpriseRoll` de 0 à 99, la surprise tombe sur 0 (1 %). */
export function resolveDiceRoll(face: number, surpriseRoll: number): DiceRoll {
	return surpriseRoll === 0 ? { kind: 'surprise' } : { kind: 'face', face }
}
