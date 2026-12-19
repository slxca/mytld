export const site = {
  name: "my.tld",
  url: process.env.SITE_URL ?? "https://mytld.dev",
  github: "https://github.com/slxca/mytld",
  tagline: "Find a domain that's still free",
  description: "Check a name across 640 domain endings at once. Live DNS with registry verification. Free, no sign-up.",
  contact: "hello@mytld.dev",
  keywords: ["domain search", "domain availability checker", "domain name checker", "whois", "rdap", "tld", "free domain search", "domain name ideas"],
  /** Cookieless analytics (Umami-compatible). Only loaded when NEXT_PUBLIC_ANALYTICS_ID is set. */
  analytics: {
    url: process.env.NEXT_PUBLIC_ANALYTICS_URL ?? "https://analytics.slxca.com",
    websiteId: process.env.NEXT_PUBLIC_ANALYTICS_ID,
  },
  /** Betreiberangaben für Impressum (§ 5 DDG) und Datenschutzerklärung (Art. 13 DSGVO). */
  operator: {
    name: "Luca-Chris Sträter",
    street: "Hildebrandweg 48",
    city: "48429 Rheine",
    country: "Deutschland",
    phoneDisplay: "+49 178 8029790",
    phoneHref: "tel:+491788029790",
  },
};
