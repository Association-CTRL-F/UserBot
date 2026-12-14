import type { ShifumiChoice } from './shifumi_choice.ts'
import { resolveShifumiRound } from './resolve_shifumi_round.ts'

type ShifumiEndInput = {
	/** Mentions Discord des joueurs. */
	readonly challenger: string
	readonly opponent: string
	readonly challengerChoice: ShifumiChoice | null
	readonly opponentChoice: ShifumiChoice | null
}

/** Texte final d'une partie : joueur absent, égalité ou vainqueur. */
export function describeShifumiEnd(input: Readonly<ShifumiEndInput>): string {
	const { challenger, opponent, challengerChoice, opponentChoice } = input
	const intro = `${opponent} a accepté le shifumi avec ${challenger} !`
	if (challengerChoice === null) {
		return `${intro}\n\n${challenger} n'a rien choisi 😬`
	}
	if (opponentChoice === null) {
		return `${intro}\n\n${opponent} n'a rien choisi 😬`
	}
	const outcome = resolveShifumiRound(challengerChoice, opponentChoice)
	if (outcome === 'draw') {
		return `${intro}\n\nLes joueurs ont choisi le même symbole (${challengerChoice}) 😕`
	}
	const challengerWins = outcome === 'first'
	const winner = challengerWins ? challenger : opponent
	const loser = challengerWins ? opponent : challenger
	const winnerChoice = challengerWins ? challengerChoice : opponentChoice
	const loserChoice = challengerWins ? opponentChoice : challengerChoice
	return `${winner} a gagné le shifumi contre ${loser} !\n\n➡️ **${winnerChoice}** vs **${loserChoice}**`
}
