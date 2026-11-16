import Link from "next/link";

type Lang = "en" | "de";

const LABEL: Record<Lang, { eyebrow: string; updated: string; switchTo: string }> = {
  en: { eyebrow: "Legal", updated: "updated", switchTo: "Deutsch" },
  de: { eyebrow: "Rechtliches", updated: "Stand", switchTo: "English" },
};

/** Legal pages exist in English and German; `alternate` links to the other language. */
export function LegalPage({
  title,
  updated,
  lang = "en",
  alternate,
  children,
}: {
  title: string;
  updated: string;
  lang?: Lang;
  alternate?: string;
  children: React.ReactNode;
}) {
  const l = LABEL[lang];
  return (
    <main lang={lang} className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <div className="flex items-center justify-between gap-4">
        <p className="eyebrow">
          {l.eyebrow} · {l.updated} {updated}
        </p>
        {alternate && (
          <Link href={alternate} hrefLang={lang === "en" ? "de" : "en"} className="eyebrow transition-colors hover:!text-fg">
            {l.switchTo} →
          </Link>
        )}
      </div>
      <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">{title}</h1>
      <div className="prose-legal mt-8">{children}</div>
    </main>
  );
}
