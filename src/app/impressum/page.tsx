import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Impressum",
  alternates: { canonical: "/impressum", languages: { en: "/imprint" } },
};

const op = site.operator;

export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum" updated="November 2026" lang="de" alternate="/imprint">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {op.name}
        <br />
        {op.street}
        <br />
        {op.city}
        <br />
        Deutschland
      </p>

      <h2>Kontakt</h2>
      <p>
        E-Mail: <a href={`mailto:${site.contact}`}>{site.contact}</a>
      </p>

      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>
        {op.name}, {op.street}, {op.city}
      </p>

      <h2>Art des Angebots</h2>
      <p>
        my.tld ist ein kostenloses, nicht-kommerzielles Werkzeug. Es gibt keine kostenpflichtigen Tarife, keine Werbung und keine Affiliate-Links. Die Ergebnisse zur
        Verfügbarkeit stammen aus öffentlichen DNS-, RDAP- und WHOIS-Diensten und werden ohne Gewähr bereitgestellt. Prüfe vor einem Kauf immer bei deinem Registrar.
      </p>

      <h2>Haftung für Links</h2>
      <p>
        Diese Website kann Links zu externen Websites enthalten. Auf deren Inhalte haben wir keinen Einfluss und übernehmen dafür keine Gewähr. Für die Inhalte der
        verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber verantwortlich.
      </p>
    </LegalPage>
  );
}
