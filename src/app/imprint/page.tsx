import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Imprint", alternates: { canonical: "/imprint", languages: { de: "/impressum" } } };

const op = site.operator;

export default function ImprintPage() {
  return (
    <LegalPage title="Imprint" updated="November 2026" alternate="/impressum">
      <h2>Information according to § 5 DDG</h2>
      <p>
        {op.name}
        <br />
        {op.street}
        <br />
        {op.city}
        <br />
        {op.country}
      </p>

      <h2>Contact</h2>
      <p>
        Email: <a href={`mailto:${site.contact}`}>{site.contact}</a>
      </p>

      <h2>Responsible for content according to § 18 (2) MStV</h2>
      <p>
        {op.name}, {op.street}, {op.city}
      </p>

      <h2>Nature of this service</h2>
      <p>
        my.tld is a free, non-commercial tool. It has no paid plans, no advertising and no affiliate links. Availability results come from public DNS, RDAP and WHOIS
        services and are provided without warranty. Always confirm with your registrar before you buy.
      </p>

      <h2>Liability for links</h2>
      <p>
        This site may link to external websites. We have no control over their content and accept no responsibility for it. The provider or operator of each linked
        page is responsible for its content.
      </p>
    </LegalPage>
  );
}
