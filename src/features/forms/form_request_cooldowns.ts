import { TtlSet } from '../../core/cache/ttl_set.ts'

/** Membres qui viennent de recevoir un formulaire (`<commande>:<identifiant>`), 60 s par membre. */
export const formRequestCooldowns = new TtlSet<string>({ maxSize: 5_000 })
