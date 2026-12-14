import type { FormRequestSpec } from './form_request_spec.ts'

export const configFormSpec: FormRequestSpec = {
	name: 'config',
	templateKey: 'config',
	descriptionKey: 'configDescription',
	channelKey: 'CONFIG_CHANNEL_ID',
	embedTitle: 'Formulaire de config',
	missingTemplateText: 'Le formulaire de config est introuvable ou vide 😕',
	commandDescription: 'Donne le formulaire de config',
}
