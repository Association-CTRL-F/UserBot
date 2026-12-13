import type { Interaction } from 'discord.js'
import type { AppContext } from '../app_context.ts'
import type { InteractionTarget } from './interaction_target.ts'

type AuditedInteractionOptions = {
	readonly interaction: Interaction<'cached'>
	readonly target: Extract<InteractionTarget, { status: 'found' }>
	readonly outcome: 'executed' | 'failed' | 'denied'
	readonly correlationId: string
	readonly context: AppContext
}

/** Écrit une entrée d'audit ; un échec d'écriture est journalisé et jamais propagé. */
export async function auditInteraction(
	options: Readonly<AuditedInteractionOptions>,
): Promise<void> {
	const { interaction, target, outcome, correlationId, context } = options
	try {
		await context.audit.record({
			guildId: interaction.guildId,
			actorUserId: interaction.user.id,
			eventType: `${target.targetType}.${outcome}`,
			targetType: target.targetType,
			targetId: target.targetId,
			correlationId,
		})
	} catch (error) {
		context.logger.warn({ error, correlationId }, "Écriture de l'évènement d'audit impossible")
	}
}
