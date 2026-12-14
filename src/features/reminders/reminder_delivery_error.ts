/** Un rappel n'a pas pu être remis (salon introuvable ou inaccessible). */
export class ReminderDeliveryError extends Error {
	readonly code = 'E_REMINDER_DELIVERY'
}
