import type { TemplateKey } from '../templates/template_keys.ts'

/** Ce qui distingue `/config` de `/upgrade` : le reste de l'implémentation est partagé. */
export type FormRequestSpec = {
	/** Nom de la commande, aussi utilisé pour le délai d'attente par membre. */
	readonly name: string
	readonly templateKey: TemplateKey
	readonly descriptionKey: TemplateKey
	/** Clé du salon dans `guild.channels` où renvoyer le formulaire complété. */
	readonly channelKey: 'CONFIG_CHANNEL_ID' | 'UPGRADE_CHANNEL_ID'
	readonly embedTitle: string
	readonly missingTemplateText: string
	readonly commandDescription: string
}
