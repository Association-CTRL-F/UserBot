import type { FormRequestSpec } from './form_request_spec.ts'

export const upgradeFormSpec: FormRequestSpec = {
	name: 'upgrade',
	templateKey: 'upgrade',
	descriptionKey: 'upgradeDescription',
	channelKey: 'UPGRADE_CHANNEL_ID',
	embedTitle: "Formulaire d'upgrade",
	missingTemplateText: "Le formulaire d'upgrade est introuvable ou vide 😕",
	commandDescription: "Donne le formulaire d'upgrade",
}
