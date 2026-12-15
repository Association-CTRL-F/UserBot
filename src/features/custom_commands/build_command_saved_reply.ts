import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js'
import type { CustomCommandFields } from './custom_command_fields.ts'

const MESSAGE_MAX_LENGTH = 2000
const TRUNCATION_MARK = ' [...]'

export type CommandSavedReply = {
	readonly content: string
	readonly components: ActionRowBuilder<ButtonBuilder>[]
	readonly allowedMentions: { readonly parse: readonly [] }
}

/** Compte rendu de création/modification, avec prévisualisation du contenu tenant dans 2000 caractères. */
export function buildCommandSavedReply(
	action: 'créée' | 'modifiée',
	fields: Readonly<CustomCommandFields>,
	isActive: boolean,
): CommandSavedReply {
	const status = isActive ? '**activée**' : '**désactivée**'
	const aliases =
		fields.aliases.length > 0 ? `\n\n__Alias :__\n\`\`\`${fields.aliases.join(',')}\`\`\`` : ''
	const header = `La commande **${fields.name}** a bien été ${action} et est ${status} 👌${aliases}\n__Prévisualisation :__\n\n`
	const room = MESSAGE_MAX_LENGTH - header.length
	const preview =
		fields.content.length <= room
			? fields.content
			: `${fields.content.slice(0, Math.max(0, room - TRUNCATION_MARK.length))}${TRUNCATION_MARK}`

	const components =
		fields.buttonLabel !== null && fields.buttonUrl !== null
			? [
					new ActionRowBuilder<ButtonBuilder>().addComponents(
						new ButtonBuilder()
							.setLabel(fields.buttonLabel)
							.setURL(fields.buttonUrl)
							.setStyle(ButtonStyle.Link),
					),
				]
			: []
	// Le contenu est une prévisualisation : aucun ping ne doit partir.
	return {
		content: `${header}${preview}`.slice(0, MESSAGE_MAX_LENGTH),
		components,
		allowedMentions: { parse: [] },
	}
}
