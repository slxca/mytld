import Link from "next/link";
import { auth, hasRole } from "@/auth";
import { Logo } from "./logo";
import { UserMenu } from "./user-menu";

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user ?? null;

  return (
    <header className="sticky top-0 z-40 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[720px] items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/tlds" className="text-muted transition-colors hover:text-fg">
            Endings
          </Link>
          <Link href="/favorites" className="text-muted transition-colors hover:text-fg">
            Favorites
          </Link>
          {user ? (
            <UserMenu user={{ name: user.name ?? null, email: user.email ?? null, image: user.image ?? null }} staff={hasRole(user.role, "analyst")} />
          ) : (
            <Link href="/login" className="text-muted transition-colors hover:text-fg">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
