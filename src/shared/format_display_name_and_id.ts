/** « Pseudo (ID : 123) » : le pseudo du membre s'il est sur le serveur, sinon le nom d'utilisateur. */
export function formatDisplayNameAndId(
	user: Readonly<{ id: string; username: string }>,
	member: Readonly<{ displayName: string }> | null,
): string {
	return `${member?.displayName ?? user.username} (ID : ${user.id})`
}
