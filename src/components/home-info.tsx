import Link from "next/link";
import { ALL_TLDS } from "@/lib/tlds";

const STEPS = [
  ["DNS", "Asks the TLD's nameservers. A delegated name is taken, within milliseconds. No DNS record proves nothing, so those names go to the registry."],
  ["RDAP", "Asks the registry directly. Only its answer marks a name as available. That catches names that are registered but have no DNS (on hold, parked, reserved)."],
  ["WHOIS", "Fallback for registries without RDAP. Every answer is cached briefly, so repeat searches are instant."],
] as const;

const PERKS = [
  ["Favorites everywhere", "Save names and endings once, see them first in every search, on every device."],
  ["Public API", "Free tokens to check availability from your own scripts and apps."],
  ["MCP for AI tools", "Let Claude, Cursor and other AI assistants check domains for you. Hosted or self-hosted."],
  ["Live dashboard", "Your favorites, API keys and usage in one place, updated as you go."],
  ["Your data, your call", "Export everything as JSON or delete your account in one click."],
] as const;

const FAQ = [
  ["Is my.tld free?", "Yes, completely. There's no paid plan, no ads and no affiliate links. It's a tool, not a funnel."],
  ["Is there an API?", "Yes. Sign in, create a key in your dashboard and get free tokens: one per checked ending. Need more? Write to hello@mytld.dev."],
  ["Can my AI assistant use it?", "Yes. Add the my.tld MCP server to Claude, Cursor, VS Code or any MCP client. See mytld.dev/mcp."],
  ["Can I buy domains here?", "No. my.tld only tells you what's free. Register it with whichever registrar you trust."],
  [
    "What does “Unverified” mean?",
    "The name has no DNS record, but the registry didn't answer in time or limits automated lookups. That doesn't mean it's free: registered domains can have no DNS. Check with a registrar before relying on it.",
  ],
  ["Do you keep my searches?", "Your recent searches stay in your browser. The server only caches each domain's status, not who asked, and never sells or acts on it."],
  ["Why sign in?", "Only to sync saved domains and pinned endings across devices. Signed out, they live in this browser, and they're merged into your account when you sign in."],
  ["Is “Available” always right?", "It's what the registry reports at that moment. Premium pricing or registry policies can still apply, so your registrar has the final word."],
] as const;

export function HomeInfo({ authed = false }: { authed?: boolean }) {
  return (
    <div className="mt-20 space-y-24">
      <section>
        <p className="eyebrow">How it works</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">Fast first, then certain.</h2>
        <ol className="mt-8 divide-y divide-line border-y border-line">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="grid grid-cols-[3rem_1fr] gap-x-4 py-5 sm:grid-cols-[3rem_6rem_1fr]">
              <span className="font-mono text-xs text-brand">0{i + 1}</span>
              <span className="font-mono text-sm text-fg">{title}</span>
              <p className="col-start-2 mt-1 text-sm leading-6 text-muted sm:col-start-3 sm:mt-0">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[13px] text-faint">
          Popular endings first, all <span className="font-mono text-brand">{ALL_TLDS.length}</span> on demand. Press <span className="kbd">/</span> anywhere to search.
        </p>
      </section>

      {!authed && (
        <section className="relative overflow-hidden rounded-lg border border-brand/20 bg-brand/[0.04] p-6 sm:p-8">
          <p className="eyebrow !text-brand">Free account</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.04em]">More with an account.</h2>
          <ul className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {PERKS.map(([title, body]) => (
              <li key={title} className="flex gap-3">
                <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
                <div>
                  <p className="text-[15px] text-fg">{title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-muted">{body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-md bg-brand px-5 text-sm font-medium text-brand-ink transition-[opacity,box-shadow] hover:opacity-90 hover:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_15%,transparent)]"
            >
              Sign in, it&apos;s free
            </Link>
            <span className="text-sm text-faint">Email link, GitHub or Google. No password.</span>
          </div>
        </section>
      )}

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
