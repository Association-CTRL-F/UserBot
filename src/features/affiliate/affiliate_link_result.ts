export type AffiliateLinkResult =
	| { readonly ok: true; readonly longUrl: string; readonly shortUrl: string }
	| { readonly ok: false; readonly longUrl: string; readonly reason: string }
