import type { APIEmbedField } from 'discord.js'
import type { ReminderStatus } from '../../core/database/tables/reminders_table.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { formatDuration } from '../../shared/format_duration.ts'
import type { Reminder } from './reminder.ts'

const MAX_ERROR_LENGTH = 200

const STATUS_LABELS: Readonly<Record<ReminderStatus, string>> = {
	pending: 'en attente',
	processing: 'envoi en cours',
	failed: 'échec, nouvel essai prévu',
	dead: 'abandonné après plusieurs échecs',
	sent: 'envoyé',
	cancelled: 'annulé',
}

/** Champ d'embed d'un rappel dans `/remind view`. */
export function formatReminderField(reminder: Readonly<Reminder>): APIEmbedField {
	const lines = [
		reminder.content,
		`Échéance : ${formatDiscordTimestamp(reminder.dueAt)}`,
		reminder.recurrenceSeconds === null
			? null
			: `Répétition : toutes les ${formatDuration(reminder.recurrenceSeconds * 1000)}`,
		reminder.lastError === null
			? null
			: `Dernière erreur : ${reminder.lastError.slice(0, MAX_ERROR_LENGTH)}`,
	]
	return {
		name: `Rappel #${reminder.id} — ${STATUS_LABELS[reminder.status]}`,
		value: lines.filter((line) => line !== null).join('\n'),
	}
}
