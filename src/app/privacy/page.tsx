import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy", languages: { de: "/datenschutz" } } };

// Describes what the code actually does. Have it reviewed before launch. It is not legal advice.
export default function PrivacyPage() {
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

      <h2>Your rights</h2>
      <p>
        You have the right to access, rectify, erase and restrict the processing of your data, the right to data portability, and the right to object (Art. 15–21
        GDPR). Signed-in users can do the most common of these themselves on the <Link href="/account">account page</Link>: download all stored data as JSON, or
        delete the account with all favorites immediately. For anything else, email <a href={`mailto:${site.contact}`}>{site.contact}</a>. You may also lodge a
        complaint with a data protection supervisory authority.
      </p>

      <h2>Usage statistics</h2>
      <p>
        We count how many searches and domain checks happen per day. These are anonymous totals without names, IP addresses or user ids, and they are deleted after
        40 days. Administrators see aggregated figures (number of users, sign-ups, popular endings), never individual searches.
      </p>

      <h2>Account suspension</h2>
      <p>
        To prevent abuse we may suspend accounts. Administrative actions on accounts (role changes, suspensions, deletions) are recorded in an internal audit log
        with the acting administrator, the affected account and the time. Legal basis: Art. 6(1)(f) GDPR.
      </p>
    </LegalPage>
  );
}
