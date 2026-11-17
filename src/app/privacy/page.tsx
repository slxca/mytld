import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { getSettings } from "@/lib/settings";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy", languages: { de: "/datenschutz" } } };

// Describes what the code actually does. Have it reviewed before launch. It is not legal advice.
export default async function PrivacyPage() {
  const { apiLogRetentionDays, auditLogRetentionDays } = await getSettings();

  return (
    <LegalPage title="Privacy policy" updated="November 2026" alternate="/datenschutz">
      <p>
        my.tld is built to collect as little as possible. There are no ads, no analytics and no third-party trackers. This page explains what we do process and why.
      </p>

      <h2>Controller</h2>
      <p>
        {site.operator.name}, {site.operator.street}, {site.operator.city}, {site.operator.country}. See the <Link href="/imprint">imprint</Link>. Contact: <a href={`mailto:${site.contact}`}>{site.contact}</a>.
      </p>

      <h2>Domain searches</h2>
      <ul>
        <li>
          The names you search are sent to public DNS resolvers (Cloudflare, Google) and to the RDAP and WHOIS services of the responsible registries. That’s how we
          find out whether a domain is available.
        </li>
        <li>
          Each domain&apos;s status (available/taken) is cached for up to 6 hours so repeat lookups are fast. The cache does not store who searched, and we don&apos;t keep a
          search history.
        </li>
        <li>We never sell, share or act on your searches. We don&apos;t register domains you look up.</li>
        <li>Legal basis: Art. 6(1)(f) GDPR (legitimate interest in providing the service).</li>
      </ul>

      <h2>Abuse protection</h2>
      <p>
        To prevent abuse, we count requests per IP address in fixed one-minute windows. The counter is kept in memory and expires after one minute. Legal basis: Art.
        6(1)(f) GDPR.
      </p>

      <h2>Favorites</h2>
      <ul>
        <li>Signed out: favorites are stored only in your browser&apos;s local storage and never leave your device.</li>
        <li>
          Signed in: favorites are stored in our database, linked to your account, so you can use them on every device. You can remove them at any time. Legal basis:
          Art. 6(1)(b) GDPR (providing the service you asked for).
        </li>
      </ul>

      <h2>API</h2>
      <ul>
        <li>
          <strong>Keys:</strong> for each API key we store its name, a short prefix, a one-way hash (never the key itself), when it was created and when it was last
          used. You can revoke keys at any time in your dashboard.
        </li>
        <li>
          <strong>Request log:</strong> for every API request we store the time, the path filter, the name checked, the number of endings, the tokens used, the
          status code and the key or connected app used. This powers your usage dashboard, the token accounting and abuse prevention. The log is deleted automatically after{" "}
          {apiLogRetentionDays} days.
        </li>
        <li>
          <strong>Account settings for the API:</strong> your token balance, whether API access is enabled and, if set, an individual rate limit. Kept as long as
          your account exists.
        </li>
        <li>
          <strong>Connected apps (MCP):</strong> when you sign in to an AI tool such as Claude Code with your my.tld account, we store the app&apos;s name and
          redirect addresses as it registered them, your consent (when you connected it, when it was last used) and one-way hashes of its access and refresh
          tokens (never the tokens themselves). The app gets no access to your email, favorites or settings. You can disconnect apps at any time in your
          dashboard; expired tokens are deleted automatically.
        </li>
        <li>Rate limiting uses short-lived counters per account that expire after one minute.</li>
        <li>Legal basis: Art. 6(1)(b) GDPR (providing the API you asked for) and Art. 6(1)(f) GDPR (preventing abuse).</li>
      </ul>

      <h2>Accounts and sign-in</h2>
      <ul>
        <li>An account is optional. If you sign in, we store your email address and, if your provider supplies them, your name and profile picture.</li>
        <li>
          <strong>Email link:</strong> we send the sign-in email through Resend (Resend, Inc., USA). Resend processes your email address to deliver the message.
        </li>
        <li>
          <strong>GitHub / Google:</strong> if you sign in with either provider, you are redirected to them, and we receive your basic profile from them. Their own
          privacy policies apply.
        </li>
        <li>
          Transfers to the USA are based on the EU-US Data Privacy Framework or standard contractual clauses, depending on the provider.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        We only set cookies that are strictly necessary for sign-in: a session cookie and short-lived security cookies (CSRF, callback). There are no tracking or
        marketing cookies, so there&apos;s no cookie banner.
      </p>

      <h2>Hosting</h2>
      <p>
        The service runs on servers of Hetzner Online GmbH in Germany. When you visit the site, your browser sends technical data (such as IP address, user agent and
        time of request). This data is needed to deliver the site and is not used to profile you.
      </p>

      <h2>Usage statistics</h2>
      <p>
        We count how many searches and domain checks happen per day. These are anonymous totals without names, IP addresses or user ids, and they are deleted after
        40 days. For the API we evaluate the request log in aggregated form (tokens and requests per day, response codes, path filters).
      </p>

      <h2>Access by our team</h2>
      <p>Access to personal data is limited by role and to what each task needs:</p>
      <ul>
        <li>
          <strong>Analysts</strong> see aggregated statistics only (numbers of users, sign-ups, searches, API usage and popular endings). They cannot see
          individual accounts.
        </li>
        <li>
          <strong>Administrators</strong> can additionally see the account list with email address, name, role, sign-up date, last activity, token balance and the
          number of favorites and API keys, as well as API usage per account in aggregated form (tokens per day, response codes). They never see which names you
          searched or checked through the API, and never see your API keys.
        </li>
        <li>
          Administrators can change roles, adjust token balances and rate limits, disable API access, revoke API keys, suspend and delete accounts, for example after
          you ask for more tokens or to stop abuse. Legal basis: Art. 6(1)(b) and (f) GDPR.
        </li>
      </ul>

      <h2>Account suspension and audit log</h2>
      <p>
        To prevent abuse we may suspend accounts. Every administrative action (role changes, token and rate-limit adjustments, API access, key revocations,
        suspensions, deletions and setting changes) is recorded in an internal audit log with the acting administrator, the affected account (id and email
        address), the action and the time. This serves accountability (Art. 5(2) GDPR) and is based on Art. 6(1)(f) GDPR. Entries are deleted automatically after{" "}
        {auditLogRetentionDays} days, also if the affected account was deleted earlier.
      </p>

      <h2>Storage periods</h2>
      <ul>
        <li>Account, favorites, API keys and connected apps: until you delete them or your account.</li>
        <li>App access tokens: 1 hour; refresh tokens: 30 days, at most 180 days per connection.</li>
        <li>API request log: {apiLogRetentionDays} days.</li>
        <li>Admin audit log: {auditLogRetentionDays} days.</li>
        <li>Anonymous daily usage counters: 40 days.</li>
        <li>Unused sign-in links: they expire after 24 hours and are then deleted.</li>
      </ul>

      <h2>Your rights</h2>
      <p>
        You have the right to access, rectify, erase and restrict the processing of your data, the right to data portability, and the right to object (Art. 15–21
        GDPR). Signed-in users can do the most common of these themselves on the <Link href="/dashboard/account">account page</Link>: download all stored data as JSON (including API keys and usage), or
        delete the account with all favorites, API keys and API logs immediately. For anything else, email <a href={`mailto:${site.contact}`}>{site.contact}</a>. You may also lodge a
        complaint with a data protection supervisory authority.
      </p>
    </LegalPage>
  );
}
