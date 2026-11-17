import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { ConsentForm } from "@/components/oauth/consent-form";
import { db, users } from "@/db";
import { AuthorizePageError, AuthorizeRedirectError, parseAuthorizeRequest } from "@/lib/oauth/authorize-request";
import { isLoopback } from "@/lib/oauth/redirect";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Connect an app",
  robots: { index: false, follow: false },
};

const nf = new Intl.NumberFormat("en-US");

/**
 * OAuth authorization endpoint. Validates the request, makes the user sign in,
 * then asks for consent. The decision is handled by a server action.
 */
export default async function AuthorizePage({ searchParams }: PageProps<"/oauth/authorize">) {
  const params = await searchParams;
  const query = new URLSearchParams(Object.entries(params).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();

  /* ── validate before anything else ── */

  let request;

  try {
    request = await parseAuthorizeRequest(params);
  } catch (err) {
    if (err instanceof AuthorizeRedirectError) redirect(err.redirectTo);
    if (err instanceof AuthorizePageError) return <ErrorView message={err.message} />;

    throw err;
  }

  /* ── sign in ── */

  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect(`/login?callbackUrl=${encodeURIComponent(`/oauth/authorize?${query}`)}`);
  }

  const [user] = await db.select({ email: users.email, credits: users.apiCredits, apiEnabled: users.apiEnabled }).from(users).where(eq(users.id, userId)).limit(1);

  if (!user?.apiEnabled) {
    return <ErrorView message="API access is disabled for this account, so apps can't be connected. Contact hello@mytld.dev." />;
  }

  /* ── consent ── */

  const target = new URL(request.redirectUri);
  const destination = isLoopback(target) ? "an app on this computer" : target.protocol === "https:" ? target.host : `${target.protocol}//`;
  const verifiedDomain = request.client.kind === "cimd" ? new URL(request.client.id).host : null;

  return (
    <main className="mx-auto w-full max-w-[560px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <p className="eyebrow !text-brand">Connect an app</p>

      {/* No client logo on purpose: loading it would leak the user's IP to the app's server before they consented. */}
      <h1 className="mt-5 font-display text-[32px] font-bold leading-[1.1] tracking-[-0.04em]">
        <span className="text-brand">{request.client.name}</span> wants to check domains for you.
      </h1>

      <p className="mt-3 text-sm text-faint">
        {verifiedDomain ? (
          <>
            Published by <span className="font-mono text-muted">{verifiedDomain}</span>
          </>
        ) : (
          "This app registered itself and isn't verified by my.tld. Only continue if you started this sign-in."
        )}
      </p>

      <ul className="mt-8 divide-y divide-line border-y border-line text-sm">
        <li className="flex gap-3 py-4">
          <span className="text-brand">✓</span>
          <span className="text-muted">
            Check domain availability through the my.tld MCP server. Each checked ending uses one token from your balance (
            <span className="text-fg">{nf.format(user.credits)}</span> left).
          </span>
        </li>
        <li className="flex gap-3 py-4">
          <span className="text-faint">✕</span>
          <span className="text-muted">No access to your favorites, account settings or email address.</span>
        </li>
      </ul>

      <p className="mt-6 text-sm leading-6 text-muted">
        Signed in as <span className="text-fg">{user.email}</span>. After you allow it, you&apos;ll be sent back to {destination}. You can disconnect it any time in your{" "}
        <Link href="/dashboard/api" className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
          dashboard
        </Link>
        .
      </p>

      <ConsentForm query={query} appName={request.client.name} />
    </main>
  );
}

function ErrorView({ message }: { message: string }) {
  return (
    <main className="mx-auto w-full max-w-[560px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      <p className="eyebrow">Connect an app</p>
      <h1 className="mt-4 font-display text-[32px] font-bold leading-[1.1] tracking-[-0.04em]">This sign-in can&apos;t continue.</h1>
      <p className="mt-4 text-sm leading-6 text-muted">{message}</p>
      <Link href="/" className="mt-8 inline-block text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
        Back to my.tld
      </Link>
    </main>
  );
}
