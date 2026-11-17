"use server";

import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db, users } from "@/db";
import { AuthorizePageError, AuthorizeRedirectError, errorRedirect, parseAuthorizeRequest, successRedirect } from "@/lib/oauth/authorize-request";
import { issueCode, upsertGrant } from "@/lib/oauth/tokens";

export type Decision = { ok: true; redirectTo: string } | { ok: false; message: string };

/**
 * Approve or deny on the consent page. The request is re-validated from the raw
 * query here: nothing the browser sends besides the decision is trusted.
 *
 * Returns the URL to navigate to; the client does the navigation, so redirects
 * to http://localhost (native apps) aren't blocked by the CSP form-action rule.
 */
export async function decideAuthorization(query: string, allow: boolean): Promise<Decision> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { ok: false, message: "Your session expired. Reload the page and sign in again." };
  }

  try {
    const request = await parseAuthorizeRequest(Object.fromEntries(new URLSearchParams(query)));

    if (!allow) {
      return { ok: true, redirectTo: errorRedirect(request.redirectUri, request.state, "access_denied", "The user denied access.") };
    }

    const [user] = await db.select({ apiEnabled: users.apiEnabled, bannedAt: users.bannedAt }).from(users).where(eq(users.id, userId)).limit(1);

    if (!user || user.bannedAt || !user.apiEnabled) {
      return { ok: true, redirectTo: errorRedirect(request.redirectUri, request.state, "access_denied", "API access is disabled for this account.") };
    }

    const grantId = await upsertGrant(userId, request.client.id, request.scope);
    const code = await issueCode({ grantId, redirectUri: request.redirectUri, codeChallenge: request.codeChallenge, resource: request.resource });

    return { ok: true, redirectTo: successRedirect(request.redirectUri, code, request.state) };
  } catch (err) {
    if (err instanceof AuthorizeRedirectError) return { ok: true, redirectTo: err.redirectTo };
    if (err instanceof AuthorizePageError) return { ok: false, message: err.message };

    throw err;
  }
}
