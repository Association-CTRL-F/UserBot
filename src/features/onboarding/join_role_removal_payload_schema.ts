import { z } from 'zod'

/** La tâche `join_role_removal` n'a pas de données : la cible est le membre. */
export const joinRoleRemovalPayloadSchema = z.object({}).nullable()
