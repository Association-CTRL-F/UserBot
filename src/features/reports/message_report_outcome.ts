/** Résultat d'un signalement : `duplicate` = déjà signalé par cet utilisateur, `closed` = déjà traité. */
export type MessageReportOutcome = 'created' | 'added' | 'duplicate' | 'deleted' | 'closed'
