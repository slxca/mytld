import Link from "next/link";
import { auth, hasRole } from "@/auth";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user?.id ? session.user : null;

  return (
    <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-3 text-sm sm:gap-5">
          <Link href="/tlds" className="text-muted transition-colors hover:text-fg">
            Endings
          </Link>
          <Link href="/favorites" className="hidden text-muted transition-colors hover:text-fg sm:inline">
            Favorites
          </Link>
          <Link href="/docs" className="hidden text-muted sm:inline transition-colors hover:text-fg">
            Docs
          </Link>
          <Link href="/mcp" prefetch={false} className="hidden text-muted sm:inline transition-colors hover:text-fg">
            MCP
          </Link>
          <ThemeToggle />
          {user ? (
            <UserMenu user={{ name: user.name ?? null, email: user.email ?? null, image: user.image ?? null }} staff={hasRole(user.role, "analyst")} />
          ) : (
            <Link
              href="/login"
              className="inline-flex h-8 items-center whitespace-nowrap rounded-md bg-brand px-3.5 text-sm font-medium text-brand-ink transition-[opacity,box-shadow] hover:opacity-90 hover:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand)_15%,transparent)]"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
