import { AttachmentBuilder, EmbedBuilder } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { TemplateRepository } from '../templates/template_repository.ts'
import type { Template } from '../templates/template_repository.ts'
import { formatUpdatedAtFooter } from './format_updated_at_footer.ts'
import { MissingWelcomeTemplateError } from './missing_welcome_template_error.ts'
import type { WelcomeTextSet } from './welcome_text_set.ts'

const EMBED_COLOR = 0x3366ff

/** Publie (publiquement) les modèles d'un texte d'accueil : un embed par modèle, image sur le premier. */
export async function sendWelcomeText(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
	textSet: Readonly<WelcomeTextSet>,
): Promise<void> {
	await runDeferredCommand(interaction, { ephemeral: false }, async () => {
		const repository = new TemplateRepository(context.db.userbot)
		const templates: Template[] = []
		for (const key of textSet.keys) {
			const template = await repository.get(interaction.guildId, key)
			if (template === null) {
				throw new MissingWelcomeTemplateError(`Le modèle \`${key}\` est introuvable 😕`)
			}
			templates.push(template)
		}

		const embeds = templates.map((template) =>
			new EmbedBuilder().setColor(EMBED_COLOR).setDescription(template.content),
		)
		embeds[0]?.setImage(`attachment://${textSet.imageName}`)
		if (textSet.showUpdatedAt) {
			const footer = formatUpdatedAtFooter(
				templates.map((template) => template.updatedAt),
				context.config.current.timezone,
			)
			if (footer !== null) {
				embeds.at(-1)?.setFooter({ text: footer })
			}
		}
		await interaction.editReply({
			embeds,
			files: [
				new AttachmentBuilder(`config/${textSet.imageName}`, { name: textSet.imageName }),
			],
		})
	})
}
