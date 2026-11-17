/** Sent to the client on initialize; most clients put it into the model's context. */
export const INSTRUCTIONS = `my.tld checks whether domain names can be registered.

Status meanings (never paraphrase "unverified" as "probably free"):
- available: a registry confirmed the name is not registered.
- taken: the name is registered (delegated in DNS or confirmed by a registry).
- unverified: no registry answer. The name may or may not be free.

Prefer check_name for one name across many TLDs; it is a single request.
Every checked TLD costs one token, so only check the TLDs you need.`;
