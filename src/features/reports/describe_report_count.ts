export type ReportCountDescription = {
	/** Intitulé du champ ajouté au Nème signalement. */
	readonly fieldName: string
	/** Couleur de l'embed : de plus en plus rouge. */
	readonly color: number
}

const COLORS = [0xffae00, 0xff8200, 0xff6600] as const
const LAST_COLOR = 0xff3200

function getFieldName(count: number): string {
	switch (count) {
		case 1:
			return '1er signalement'
		case 2:
			return '2nd signalement'
		default:
			return `${count}ème signalement`
	}
}

/** Intitulé et couleur associés au signalement numéro `count` (à partir de 1). */
export function describeReportCount(count: number): ReportCountDescription {
	return { fieldName: getFieldName(count), color: COLORS[count - 1] ?? LAST_COLOR }
}
