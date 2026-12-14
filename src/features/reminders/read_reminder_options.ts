import type { ChatInputCommandInteraction } from 'discord.js'
import { parseDuration } from '../../shared/parse_duration.ts'
import { InvalidReminderError } from './invalid_reminder_error.ts'

const MIN_RECURRENCE_MS = 60_000
/** Un nombre sans unité vaut des millisecondes (sémantique de `ms`) : ce minimum évite les rappels instantanés. */
const MIN_DELAY_MS = 10_000
const RECURRENCE_OFF = 'off'

export type ReminderOptions = {
	readonly dueAt: Date
	readonly content: string
	readonly privateDelivery: boolean
	/** Secondes ; `null` : répétition désactivée (`off`) ; `undefined` : option non renseignée. */
	readonly recurrenceSeconds: number | null | undefined
}

/** Lit et valide les options communes à `/remind create` et `/remind edit`. */
export function readReminderOptions(
	interaction: ChatInputCommandInteraction<'cached'>,
	now: Date = new Date(),
): ReminderOptions {
	const delayMs = parseDuration(interaction.options.getString('temps', true))
	if (delayMs === null) {
		throw new InvalidReminderError('Le délai est invalide.')
	}
	if (delayMs < MIN_DELAY_MS) {
		throw new InvalidReminderError(
			'Le délai minimal est de 10 secondes. Précise une unité : `10m`, `2h`, `1d`…',
		)
	}

	const repetition = interaction.options.getString('repetition')?.trim() ?? ''
	let recurrenceSeconds: number | null | undefined
	if (repetition.toLowerCase() === RECURRENCE_OFF) {
		recurrenceSeconds = null
	} else if (repetition !== '') {
		const recurrenceMs = parseDuration(repetition)
		if (recurrenceMs === null) {
			throw new InvalidReminderError('La répétition est invalide.')
		}
		if (recurrenceMs < MIN_RECURRENCE_MS) {
			throw new InvalidReminderError("La répétition minimale est d'une minute.")
		}
		recurrenceSeconds = Math.round(recurrenceMs / 1000)
	}

	return {
		dueAt: new Date(now.getTime() + delayMs),
		content: interaction.options.getString('rappel', true).trim(),
		privateDelivery: interaction.options.getBoolean('private', true),
		recurrenceSeconds,
	}
}
