import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildCommandDetailEmbed } from './build_command_detail_embed.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

export async function commandsViewDetail(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
	name: string,
): Promise<void> {
	const command = await new CustomCommandRepository(context.db.userbot).findByName(
		interaction.guildId,
		name,
	)
	if (command === null) {
		throw new CustomCommandNotFoundError(`La commande **${name}** n'existe pas 😕`)
	}
	const fetchTag = async (userId: string | null): Promise<string | null> => {
		if (userId === null) {
			return null
		}
		const member = await interaction.guild.members.fetch(userId).catch(() => null)
		return member?.user.tag ?? null
	}
	const [creatorTag, editorTag] = await Promise.all([
		fetchTag(command.createdBy),
		fetchTag(command.updatedBy),
	])
	await interaction.reply({
		embeds: [buildCommandDetailEmbed(command, { creatorTag, editorTag })],
	})
}
