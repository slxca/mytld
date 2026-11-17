export const site = {
  name: "my.tld",
  url: process.env.AUTH_URL ?? "https://mytld.dev",
  github: "https://github.com/my-tld",
  tagline: "Find a domain that's still free",
  description: "Check a name across 640 domain endings at once. Live DNS with registry verification. Free, no sign-up.",
  /** Set to the public repository URL once it exists; source links are hidden while empty. */
  repo: process.env.NEXT_PUBLIC_REPO_URL ?? "",
  contact: "hello@mytld.dev",
  /** Operator details for imprint (§ 5 DDG) and privacy policy (Art. 13 GDPR). */
  operator: {
    name: "Luca-Chris Sträter",
    street: "Hildebrandweg 48",
    city: "48429 Rheine",
    country: "Germany",
  },
};
