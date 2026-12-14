/** Seuils de la détection de spam cross-salons. Toute modification change le comportement du bot. */
export const SPAM_THRESHOLDS = {
	windowMs: 10 * 60 * 1000,
	minMessages: 3,
	minChannels: 3,
	trackLimit: 25,
	timeoutMs: 12 * 60 * 60 * 1000,

	// Texte approximatif et suffixes aléatoires
	similarity: 0.84,
	prefixSimilarity: 0.78,
	tokenSimilarity: 0.78,
	prefixMinChars: 30,
	fuzzyMinChars: 25,
	randomStripMinChars: 8,
	randomSuffixMaxTokens: 4,
	tokenMinMatches: 4,

	// Même texte avec une fin aléatoire différente
	tailNoiseMaxTokens: 4,
	tailNoiseMaxChars: 40,
	stableCoreMinChars: 14,
	stableCoreMinTokens: 2,

	// Pièces jointes et images
	attachmentHashMaxBytes: 8 * 1024 * 1024,
	attachmentOverlap: 0.66,
	imageVisualHashSize: 16,
	imageVisualHashMaxDistance: 28,

	// Albums et rafales de médias
	albumMinImages: 2,
	albumBurstScore: 0.82,
	mediaBurstScore: 0.72,
	albumMetadataMaxScore: 0.86,

	// Texte faible ou aléatoire accompagnant des images
	lowSignalTextMaxChars: 40,
	lowSignalTextMaxTokens: 4,
	lowSignalRandomRatio: 0.75,

	// Cache d'analyse des pièces jointes
	analysisCacheMaxSize: 500,
	analysisCacheTtlMs: 30 * 60 * 1000,
} as const
