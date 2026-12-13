import { PermissionFlagsBits } from 'discord.js'

export const commandPolicies = Object.freeze({
	setup: { permissions: PermissionFlagsBits.Administrator },
	doctor: { permissions: PermissionFlagsBits.Administrator },
	'commands-admin': { permissions: PermissionFlagsBits.ManageGuild },
	form: { permissions: PermissionFlagsBits.ManageGuild },
	config: { permissions: PermissionFlagsBits.ManageGuild },
	upgrade: { permissions: PermissionFlagsBits.ManageGuild },
	giveaway: { permissions: PermissionFlagsBits.ManageGuild },
	ban: { permissions: PermissionFlagsBits.BanMembers },
	ban_scam: { permissions: PermissionFlagsBits.BanMembers },
	unban: { permissions: PermissionFlagsBits.BanMembers },
	clean: { permissions: PermissionFlagsBits.ManageMessages },
	give_member_role: { permissions: PermissionFlagsBits.ManageRoles },
	hors_sujet: { permissions: PermissionFlagsBits.ManageMessages },
	mute: { permissions: PermissionFlagsBits.ModerateMembers },
	unmute: { permissions: PermissionFlagsBits.ModerateMembers },
	slowmode: { permissions: PermissionFlagsBits.ManageChannels },
	staff: { permissions: PermissionFlagsBits.ManageRoles },
	stop_spam: { permissions: PermissionFlagsBits.ManageMessages },
	warn_command: { permissions: PermissionFlagsBits.ModerateMembers },
	warns: { permissions: PermissionFlagsBits.ModerateMembers },
	whois: { permissions: PermissionFlagsBits.ModerateMembers },
	bans: { permissions: PermissionFlagsBits.ViewAuditLog },
	bp: { permissions: PermissionFlagsBits.ManageGuild },
})

export const applyDefaultPermissions = (command) => {
	for (const builder of [command.data, command.contextMenu]) {
		const policy = commandPolicies[builder?.name]
		if (policy?.permissions && typeof builder?.setDefaultMemberPermissions === 'function') {
			builder.setDefaultMemberPermissions(policy.permissions)
		}
	}
	return command
}

export const checkCommandPermission = (interaction) => {
	const policy = commandPolicies[interaction.commandName]
	if (!policy?.permissions) return { allowed: true }
	if (!interaction.inGuild())
		return { allowed: false, reason: 'Cette commande est réservée au serveur.' }
	if (!interaction.memberPermissions?.has(policy.permissions)) {
		return {
			allowed: false,
			reason: "Tu n'as pas la permission nécessaire pour utiliser cette commande.",
		}
	}
	return { allowed: true }
}

export const ensureTargetHierarchy = ({ interaction, targetMember }) => {
	if (!targetMember) return { allowed: true }
	if (targetMember.id === interaction.user.id)
		return { allowed: false, reason: 'Tu ne peux pas te cibler toi-même.' }
	if (targetMember.id === interaction.guild.ownerId)
		return { allowed: false, reason: 'Le propriétaire du serveur ne peut pas être ciblé.' }
	if (
		interaction.member?.roles?.highest &&
		targetMember.roles.highest.position >= interaction.member.roles.highest.position &&
		interaction.user.id !== interaction.guild.ownerId
	)
		return { allowed: false, reason: 'Ce membre possède un rôle supérieur ou égal au tien.' }
	return { allowed: true }
}

const componentPolicies = Object.freeze([
	{ prefix: 'command-create', permissions: PermissionFlagsBits.ManageGuild },
	{ prefix: 'command-edit', permissions: PermissionFlagsBits.ManageGuild },
	{ prefix: 'select-edit-form', permissions: PermissionFlagsBits.ManageGuild },
	{ prefix: 'form-edit', permissions: PermissionFlagsBits.ManageGuild },
	{ prefix: 'roles', permissions: PermissionFlagsBits.ManageRoles },
	{ prefix: 'bp', permissions: PermissionFlagsBits.ManageGuild },
])

export const checkComponentPermission = (interaction) => {
	const policy = componentPolicies.find(
		(item) =>
			interaction.customId === item.prefix ||
			interaction.customId.startsWith(`${item.prefix}:`),
	)
	if (!policy) return { allowed: true }
	if (!interaction.inGuild())
		return { allowed: false, reason: 'Cette action est réservée au serveur.' }
	if (!interaction.memberPermissions?.has(policy.permissions)) {
		return {
			allowed: false,
			reason: "Tu n'as pas la permission nécessaire pour effectuer cette action.",
		}
	}
	return { allowed: true }
}

export const isPrivilegedCommand = (commandName) => Boolean(commandPolicies[commandName])

export const isProtectedComponent = (customId) =>
	componentPolicies.some(
		(item) => customId === item.prefix || customId.startsWith(`${item.prefix}:`),
	)
