import { ALL_TLDS } from "@/lib/tlds";

const STEPS = [
  ["DNS", "Asks the TLD's nameservers. A delegated name is taken, within milliseconds. No DNS record proves nothing, so those names go to the registry."],
  ["RDAP", "Asks the registry directly. Only its answer marks a name as available. That catches names that are registered but have no DNS (on hold, parked, reserved)."],
  ["WHOIS", "Fallback for registries without RDAP. Every answer is cached briefly, so repeat searches are instant."],
] as const;

const SOON = [
  ["Domain watching", "Watch a taken domain and get an email the moment it drops and becomes available again."],
  ["Public API", "Check availability from your own scripts and apps, with the same DNS-plus-registry verification."],
  ["And more", "Bulk checks, name ideas and smarter suggestions. Have a wish? Write to hello@mytld.dev."],
] as const;

const FAQ = [
  ["Is my.tld free?", "Yes, completely. There's no paid plan, no ads and no affiliate links. It's a tool, not a funnel."],
  ["Can I buy domains here?", "No. my.tld only tells you what's free. Register it with whichever registrar you trust."],
  [
    "What does “Unverified” mean?",
    "The name has no DNS record, but the registry didn't answer in time or limits automated lookups. That doesn't mean it's free: registered domains can have no DNS. Check with a registrar before relying on it.",
  ],
  ["Do you keep my searches?", "Your recent searches stay in your browser. The server only caches each domain's status, not who asked, and never sells or acts on it."],
  ["Why sign in?", "Only to sync saved domains and pinned endings across devices. Signed out, they live in this browser, and they're merged into your account when you sign in."],
  ["Is “Available” always right?", "It's what the registry reports at that moment. Premium pricing or registry policies can still apply, so your registrar has the final word."],
] as const;

export function HomeInfo() {
  return (
    <div className="mt-28 space-y-24">
      <section>
        <p className="eyebrow">How it works</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">Fast first, then certain.</h2>
        <ol className="mt-8 divide-y divide-line border-y border-line">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[3rem_1fr] gap-x-4 py-5 sm:grid-cols-[3rem_6rem_1fr]">
              <span className="font-mono text-xs text-faint">0{i + 1}</span>
              <span className="font-mono text-sm text-fg">{title}</span>
              <p className="col-start-2 mt-1 text-sm leading-6 text-muted sm:col-start-3 sm:mt-0">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[13px] text-faint">
          Popular endings first, all <span className="font-mono text-muted">{ALL_TLDS.length}</span> on demand. Press <span className="kbd">/</span> anywhere to search.
        </p>
      </section>

      <section>
        <p className="eyebrow">Coming soon</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">What&apos;s next.</h2>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {SOON.map(([title, body]) => (
            <li key={title} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1 py-5 sm:grid-cols-[12rem_1fr_auto]">
              <span className="text-[15px] text-fg">{title}</span>
              <p className="col-span-2 row-start-2 text-sm leading-6 text-muted sm:col-span-1 sm:row-start-auto">{body}</p>
              <span className="col-start-2 row-start-1 rounded border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-faint sm:col-start-3">
                Soon
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <p className="eyebrow">FAQ</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">Short answers.</h2>
        <div className="mt-8 border-t border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-line [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] text-fg">
                {q}
                <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-faint transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </summary>
              <p className="-mt-1 pb-5 pr-8 text-sm leading-6 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
