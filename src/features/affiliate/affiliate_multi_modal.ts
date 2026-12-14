import { defineModal } from '../../app/interactions/define_modal.ts'
import { AFFILIATE_MULTI_MODAL_ID } from './affiliate_multi_modal_id.ts'
import { runAffiliate } from './run_affiliate.ts'

export const affiliateMultiModal = defineModal({
	kind: 'modal',
	prefix: AFFILIATE_MULTI_MODAL_ID,
	aliases: [],
	permission: null,
	execute: async (interaction, _args, context) => {
		const longUrls = interaction.fields
			.getTextInputValue('liens-affiliate-multi')
			.split('\n')
			.map((line) => line.trim())
			.filter((line) => line !== '')
		await runAffiliate(interaction, context, longUrls)
	},
})
