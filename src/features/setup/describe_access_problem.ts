import type { ChannelAccess } from './channel_access.ts'

/** Problème d'accès du bot à un salon, en clair, ou `null` s'il peut y faire ce qu'il doit. */
export function describeAccessProblem(access: Readonly<ChannelAccess>): string | null {
	switch (access.kind) {
		case 'missing':
			return 'introuvable'
		case 'hidden':
			return 'invisible pour le bot (ViewChannel)'
		case 'visible':
			return access.missingPermissions.length === 0
				? null
				: `permissions manquantes : ${access.missingPermissions.join(', ')}`
	}
}
