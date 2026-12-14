import { createSpamInspector } from './create_spam_inspector.ts'

/** Inspecteur partagé par l'étape des nouveaux messages et l'évènement des messages modifiés. */
export const spamInspector = createSpamInspector()
