import { site } from "@/lib/site";

/** Building blocks shared by every /docs page. */

export const BASE = site.url.replace(/\/$/, "");

export const linkCls = "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg";

export function Code({ children }: { children: string }) {
  return <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-[12.5px] leading-5 text-muted">{children}</pre>;
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-6 text-muted">{children}</p>;
}

export function Label({ children }: { children: React.ReactNode }) {
  return <p className="eyebrow mt-8 !text-brand/80">{children}</p>;
}

export function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-20 first-of-type:mt-10">
      <h2 className="font-display text-2xl font-bold tracking-[-0.04em]">
        <a href={`#${id}`} className="group inline-flex items-baseline gap-2">
          <span className="font-mono text-base text-brand/60 transition-colors group-hover:text-brand">#</span>
          {title}
        </a>
      </h2>
      {children}
    </section>
  );
}

/** Two-column definition list (name → description). */
export function DefList({ rows, mono = true }: { rows: [React.ReactNode, React.ReactNode][]; mono?: boolean }) {
  return (
    <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
      {rows.map(([name, desc], i) => (
        <div key={i} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt className={mono ? "font-mono text-fg" : "text-fg"}>{name}</dt>
          <dd className="text-muted">{desc}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Endpoint({ method = "GET", children }: { method?: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 flex items-center gap-3 overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-[12.5px]">
      <span className="rounded border border-brand/30 bg-brand/10 px-1.5 py-0.5 text-[11px] font-medium text-brand">{method}</span>
      <span className="whitespace-nowrap text-fg">{children}</span>
    </div>
  );
}

/** Page frame: heading, intro and the right-hand "On this page" list. */
export function DocPage({
  eyebrow,
  title,
  intro,
  toc,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro: React.ReactNode;
  toc: [id: string, label: string][];
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-12">
      <article className="min-w-0 max-w-[720px] flex-1">
        <p className="eyebrow !text-brand">{eyebrow}</p>
        <h1 className="mt-3 font-display text-[36px] font-bold leading-[1.05] tracking-[-0.05em]">{title}</h1>
        <p className="mt-4 max-w-[36rem] text-sm leading-6 text-muted">{intro}</p>
        {children}
      </article>

      {toc.length > 0 && (
        <nav aria-label="On this page" className="sticky top-24 hidden h-fit w-44 shrink-0 text-sm xl:block">
          <p className="eyebrow">On this page</p>
          <ul className="mt-3 space-y-2 border-l border-line">
            {toc.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="-ml-px block border-l border-transparent pl-3 text-faint transition-colors hover:border-brand hover:text-fg">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
