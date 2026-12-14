export type CoinFlipOutcome = 'Pile' | 'Face' | 'Tranche'

/** Résultat d'un tirage de 0 à 99 : Pile 49 %, Face 49 %, Tranche 2 %. */
export function resolveCoinFlip(roll: number): CoinFlipOutcome {
	if (roll < 49) {
		return 'Pile'
	}
	return roll < 98 ? 'Face' : 'Tranche'
}
