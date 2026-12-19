/** Registrar search pages. Plain URLs, no affiliate tracking. */
const REGISTRARS: { name: string; url: (domain: string) => string }[] = [
  { name: "Cloudflare", url: (d) => `https://domains.cloudflare.com/?domain=${d}` },
  { name: "Porkbun", url: (d) => `https://porkbun.com/checkout/search?q=${d}` },
  { name: "Namecheap", url: (d) => `https://www.namecheap.com/domains/registration/results/?domain=${d}` },
  { name: "Spaceship", url: (d) => `https://www.spaceship.com/domain-search/?query=${d}` },
  { name: "GoDaddy", url: (d) => `https://www.godaddy.com/domainsearch/find?domainToCheck=${d}` },
];

/** Where to register (or try to register) a domain. */
export function RegistrarList({ domain, available }: { domain: string; available: boolean }) {
  return (
    <section className="px-6 pt-6">
      <h3 className="eyebrow">{available ? "Register at" : "Try at a registrar"}</h3>
      <ul className="mt-3 overflow-hidden rounded-card border border-line">
        {REGISTRARS.map((r) => (
          <li key={r.name} className="border-b border-line last:border-b-0">
            <a
              href={r.url(domain)}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="flex h-11 items-center justify-between px-4 text-sm text-fg transition-colors hover:bg-raised"
            >
              {r.name}
              <span className="text-faint">↗</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[12px] text-faint">Plain links, no affiliate tracking. Prices vary by registrar.</p>
    </section>
  );
}
