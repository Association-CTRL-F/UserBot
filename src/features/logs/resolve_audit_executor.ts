import type { Client, User } from 'discord.js'

/** Utilisateur complet à l'origine d'une entrée d'audit (l'entrée n'en fournit parfois qu'une version partielle). */
export async function resolveAuditExecutor(
	client: Client,
	executorId: string | null | undefined,
): Promise<User | null> {
	if (executorId === null || executorId === undefined) {
		return null
	}
	return client.users.fetch(executorId).catch(() => null)
}
