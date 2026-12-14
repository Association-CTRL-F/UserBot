const SECOND_MS = 1000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const WEEK_MS = 7 * DAY_MS
const YEAR_MS = 365.25 * DAY_MS

const MAX_INPUT_LENGTH = 100
/** Au-delà, la date d'échéance ne tiendrait plus dans une colonne DATETIME. */
const MAX_DURATION_MS = 100 * YEAR_MS

/** Unités reconnues (en minuscules) : celles du paquet `ms` d'origine, plus quelques mots français. */
const UNIT_MS: Readonly<Record<string, number>> = {
	ms: 1,
	msec: 1,
	msecs: 1,
	millisecond: 1,
	milliseconds: 1,
	milliseconde: 1,
	millisecondes: 1,
	s: SECOND_MS,
	sec: SECOND_MS,
	secs: SECOND_MS,
	second: SECOND_MS,
	seconds: SECOND_MS,
	seconde: SECOND_MS,
	secondes: SECOND_MS,
	m: MINUTE_MS,
	min: MINUTE_MS,
	mins: MINUTE_MS,
	minute: MINUTE_MS,
	minutes: MINUTE_MS,
	h: HOUR_MS,
	hr: HOUR_MS,
	hrs: HOUR_MS,
	hour: HOUR_MS,
	hours: HOUR_MS,
	heure: HOUR_MS,
	heures: HOUR_MS,
	d: DAY_MS,
	j: DAY_MS,
	day: DAY_MS,
	days: DAY_MS,
	jour: DAY_MS,
	jours: DAY_MS,
	w: WEEK_MS,
	week: WEEK_MS,
	weeks: WEEK_MS,
	semaine: WEEK_MS,
	semaines: WEEK_MS,
	y: YEAR_MS,
	yr: YEAR_MS,
	yrs: YEAR_MS,
	year: YEAR_MS,
	years: YEAR_MS,
	an: YEAR_MS,
	ans: YEAR_MS,
}

const TOKEN = /\s*(\d*\.?\d+)\s*(\p{L}*)\s*/uy

/**
 * Lit une durée saisie par un utilisateur et la renvoie en millisecondes, ou `null` si elle est
 * invalide ou nulle. Mêmes règles que le paquet `ms` (`30s`, `1.5h`, `2 days`, un nombre seul vaut
 * des millisecondes, l'année vaut 365,25 jours), plus les combinaisons (`1h30m`, `2 jours 3 h`)
 * et des unités françaises (`j`, `jours`, `heures`, `semaines`…). Les valeurs négatives sont refusées.
 */
export function parseDuration(input: string): number | null {
	const text = input.trim().toLowerCase()
	if (text === '' || text.length > MAX_INPUT_LENGTH) {
		return null
	}

	let total = 0
	let tokenCount = 0
	TOKEN.lastIndex = 0
	while (TOKEN.lastIndex < text.length) {
		const match = TOKEN.exec(text)
		if (match === null) {
			return null
		}
		const [, amount = '', unit = ''] = match
		const unitMs = unit === '' ? 1 : UNIT_MS[unit]
		// Un nombre sans unité (millisecondes) n'est valable que seul.
		if (
			unitMs === undefined ||
			(unit === '' && (tokenCount > 0 || TOKEN.lastIndex < text.length))
		) {
			return null
		}
		total += Number(amount) * unitMs
		tokenCount++
	}

	const rounded = Math.round(total)
	return Number.isFinite(rounded) && rounded > 0 && rounded <= MAX_DURATION_MS ? rounded : null
}
