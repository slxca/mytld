import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, enabledProviders } from "@/auth";
import { site } from "@/lib/site";
import { signInWithEmail, signInWithProvider } from "../actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "This email is already linked to another sign-in method. Use the one you signed up with.",
  Verification: "That sign-in link has expired or was already used. Request a new one.",
  AccessDenied: "Access was denied.",
  Banned: "This account has been suspended. Contact us if you think this is a mistake.",
  SignupsClosed: "New sign-ups are paused right now. Existing accounts can still sign in.",
  RateLimited: "Too many sign-in emails requested. Please wait a few minutes and try again.",
  InvalidEmail: "That doesn't look like a valid email address.",
  Configuration: "Sign-in is temporarily unavailable. Please try again later.",
};

/** Only allow same-site redirect targets (Auth.js passes an absolute callbackUrl). */
function relative(url: string | undefined): string {
  if (!url) return "/";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    const u = new URL(url);
    return u.host === new URL(site.url).host ? u.pathname + u.search : "/";
  } catch {
    return "/";
  }
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [session, sp] = await Promise.all([auth(), searchParams]);
  const callback = relative(typeof sp.callbackUrl === "string" ? sp.callbackUrl : undefined);
  if (session?.user?.id) redirect(callback);

  const verify = Boolean(sp.verify);
  const error = typeof sp.error === "string" ? (ERRORS[sp.error] ?? "Something went wrong. Please try again.") : null;
  const hasOAuth = enabledProviders.includes("github") || enabledProviders.includes("google");

  return (
    <main className="mx-auto w-full max-w-[720px] flex-1 px-5 pb-24 pt-14 sm:pt-20">
      {verify ? (
        <div>
          <p className="eyebrow">Almost there</p>
          <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">Check your inbox.</h1>
          <p className="mt-4 max-w-[30rem] text-[15px] leading-7 text-muted">
            We sent a sign-in link from <span className="font-mono text-fg">auth@mytld.dev</span>. It works once and expires in 24 hours.
          </p>
          <Link href="/login" className="mt-8 inline-block text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
            Use a different method
          </Link>
        </div>
      ) : (
        <div>
          <p className="eyebrow">Account</p>
          <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.05] tracking-[-0.05em]">Sign in to sync.</h1>
          <p className="mt-4 max-w-[30rem] text-[15px] leading-7 text-muted">
            Keep saved domains and pinned endings on every device. Search works without an account. No password, nothing to pay.
          </p>

          {error && <p className="mt-8 rounded-md border border-rose-400/30 bg-rose-400/5 px-4 py-3 text-sm text-rose-200">{error}</p>}

          <div className="mt-10 max-w-sm">
            {enabledProviders.includes("resend") && (
              <form action={signInWithEmail}>
                <input type="hidden" name="redirectTo" value={callback} />
                <label htmlFor="email" className="eyebrow">
                  Email
                </label>
                <div className="mt-2 flex rounded-md border border-line bg-surface transition-colors focus-within:border-brand/60">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="h-12 min-w-0 flex-1 bg-transparent px-4 text-[15px] outline-none placeholder:text-faint"
                  />
                  <button className="m-1.5 rounded bg-brand px-4 text-sm font-medium text-brand-ink transition-colors hover:bg-brand/90">Send link</button>
                </div>
              </form>
            )}

            {hasOAuth && enabledProviders.includes("resend") && (
              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-line" />
                <span className="eyebrow !text-faint">or</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            )}

            {hasOAuth && (
              <div className="grid gap-2">
                {enabledProviders.includes("github") && (
                  <ProviderButton provider="github" redirectTo={callback} label="Continue with GitHub">
                    <path
                      fill="currentColor"
                      d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.6.2 2.9.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"
                    />
                  </ProviderButton>
                )}
                {enabledProviders.includes("google") && (
                  <ProviderButton provider="google" redirectTo={callback} label="Continue with Google">
                    <path fill="currentColor" d="M12 10.2v3.9h5.4c-.2 1.3-1.6 3.8-5.4 3.8-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
                  </ProviderButton>
                )}
              </div>
            )}

            {enabledProviders.length === 0 && <p className="text-sm text-amber-200/80">No sign-in methods are configured.</p>}

            <p className="mt-8 text-[13px] leading-6 text-faint">
              By continuing you agree to the{" "}
              <Link href="/privacy" className="underline decoration-line-strong underline-offset-4 hover:text-muted">
                privacy policy
              </Link>
              .
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

function ProviderButton({ provider, redirectTo, label, children }: { provider: string; redirectTo: string; label: string; children: React.ReactNode }) {
  return (
    <form action={signInWithProvider}>
      <input type="hidden" name="provider" value={provider} />
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <button className="flex h-12 w-full items-center gap-3 rounded-md border border-line bg-surface px-4 text-[15px] text-fg transition-colors hover:border-line-strong hover:bg-raised">
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted" aria-hidden>
          {children}
        </svg>
        {label}
        <span aria-hidden className="ml-auto font-mono text-faint">→</span>
      </button>
    </form>
  );
}
