import { ContextMenuCommandBuilder } from 'discord.js'
import { defineUserContextMenu } from '../../app/interactions/user_context_menu_command.ts'
import { fetchMemberOrNull } from '../../shared/fetch_member_or_null.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { splitMessageText } from '../templates/split_message_text.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

export const userdiagCommand = defineUserContextMenu({
	kind: 'user-context',
	data: new ContextMenuCommandBuilder().setName('userdiag'),
	permission: null,
	execute: async (interaction, context) => {
		await runDeferredCommand(interaction, { ephemeral: false }, async () => {
			const member = await fetchMemberOrNull(interaction.guild, interaction.targetUser.id)
			if (member === null) {
				throw new CustomCommandNotFoundError(
					"Je n'ai pas trouvé cet utilisateur, vérifie la mention ou l'ID 😕",
				)
			}
			const command = await new CustomCommandRepository(context.db.userbot).findByName(
				interaction.guildId,
				'userdiag',
			)
			if (command === null || command.content.trim() === '') {
				throw new CustomCommandNotFoundError(
					'Le message UserDiag est introuvable ou vide 😕',
				)
			}
			const [first = '', ...others] = splitMessageText(
				`${member.toString()}, suis les instructions ci-dessous :\n\n${command.content}`,
			)
			const allowedMentions = { users: [member.id] }
			await interaction.editReply({ content: first, allowedMentions })
			for (const chunk of others) {
				await interaction.followUp({ content: chunk, allowedMentions })
			}
		})
	},
})
