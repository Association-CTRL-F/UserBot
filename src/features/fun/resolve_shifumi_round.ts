import type { ShifumiChoice } from './shifumi_choice.ts'

export type ShifumiRoundOutcome = 'draw' | 'first' | 'second'

const BEATS: Readonly<Record<ShifumiChoice, ShifumiChoice>> = {
	pierre: 'ciseaux',
	feuille: 'pierre',
	ciseaux: 'feuille',
}

/** Issue d'une manche du point de vue du premier joueur. */
export function resolveShifumiRound(
	first: ShifumiChoice,
	second: ShifumiChoice,
): ShifumiRoundOutcome {
	if (first === second) {
		return 'draw'
	}
	return BEATS[first] === second ? 'first' : 'second'
}
