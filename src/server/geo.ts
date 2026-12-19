import { ALL_TLDS } from "@/lib/tlds";

/** Country code → ccTLD where they differ. */
const EXCEPTIONS: Record<string, string> = { gb: "uk" };

const KNOWN = new Set<string>(ALL_TLDS);

/**
 * The visitor's ccTLD, used to rank it near the top (like .de for Germany).
 * Order: CDN geo headers, then the region of the first Accept-Language entry ("de-DE" → "de").
 * No IP lookup, nothing stored.
 */
export function geoTldFrom(h: Headers): string | null {
  const country =
    h.get("cf-ipcountry") ??
    h.get("x-vercel-ip-country") ??
    h.get("x-country-code") ??
    h.get("accept-language")?.split(",")[0]?.match(/^[a-z]{2,3}-([a-z]{2})\b/i)?.[1] ??
    null;

  if (!country || country.length !== 2) return null;

  const code = country.toLowerCase();
  const tld = EXCEPTIONS[code] ?? code;

  return KNOWN.has(tld) ? tld : null;
}
