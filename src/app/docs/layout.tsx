import { DocsSidebar } from "@/components/docs/sidebar";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pb-24 pt-10 sm:pt-14 lg:flex lg:gap-12">
      <DocsSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </main>
  );
}
