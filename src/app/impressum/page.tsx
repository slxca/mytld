import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Impressum",
  description: `Impressum und rechtliche Angaben gemäß § 5 DDG für ${site.name}.`,
  alternates: { canonical: "/impressum" },
};

const op = site.operator;

export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum" updated="Dezember 2026">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {op.name}
        <br />
        {op.street}
        <br />
        {op.city}
        <br />
        {op.country}
      </p>

      <h2>Kontakt (§ 5 Abs. 1 Nr. 2 DDG)</h2>
      <p>
        Telefon: <a href={op.phoneHref}>{op.phoneDisplay}</a>
        <br />
        E-Mail: <a href={`mailto:${site.contact}`}>{site.contact}</a>
        <br />
        GitHub:{" "}
        <a href={site.github} target="_blank" rel="noopener noreferrer">
          github.com/slxca/mytld
        </a>
      </p>

      <h2>Verantwortlich für den Inhalt (§ 18 Abs. 2 MStV)</h2>
      <p>
        {op.name}
        <br />
        {op.street}
        <br />
        {op.city}
        <br />
        {op.country}
      </p>

      <h2>Art des Angebots</h2>
      <p>
        {site.name} ist ein kostenloses, nicht-kommerzielles Werkzeug zur Prüfung der Verfügbarkeit von Domainnamen. Es gibt keine kostenpflichtigen Tarife, keine
        Werbung und keine Affiliate-Links. Die Ergebnisse stammen aus öffentlichen DNS-, RDAP- und WHOIS-Diensten und werden ohne Gewähr für Richtigkeit,
        Vollständigkeit und Aktualität bereitgestellt. Eine Domain gilt nur dann als „verfügbar“, wenn die zuständige Registry dies bestätigt; dennoch sind
        Fehlauskünfte, Sonderpreise (Premium-Domains) und abweichende Registry-Richtlinien möglich. Prüfe deshalb vor einer Registrierung immer bei deinem
        Registrar. Wir registrieren keine Domains und vermitteln keine Registrierungen.
      </p>

      <h2>Verbraucherstreitbeilegung (§ 36 VSBG)</h2>
      <p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>

      <h2>Haftung für Inhalte</h2>
      <p>
        Als Diensteanbieter sind wir gemäß § 7 Abs. 1 DDG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach den §§ 8 bis 10
        DDG sind wir als Diensteanbieter jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu
        forschen, die auf eine rechtswidrige Tätigkeit hinweisen. Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den allgemeinen
        Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist erst ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei
        Bekanntwerden entsprechender Rechtsverletzungen werden wir diese Inhalte umgehend entfernen.
      </p>

      <h2>Haftung für externe Links</h2>
      <p>
        Diese Website enthält Links zu externen Websites Dritter (z. B. GitHub und Registrare), auf deren Inhalte wir keinen Einfluss haben. Für die Inhalte der
        verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber verantwortlich. Die verlinkten Seiten wurden zum Zeitpunkt der Verlinkung auf mögliche
        Rechtsverstöße überprüft; rechtswidrige Inhalte waren nicht erkennbar. Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Links umgehend
        entfernen.
      </p>

      <h2>Urheberrecht und Open Source</h2>
      <p>
        Der Quellcode dieser Website ist unter der MIT-Lizenz veröffentlicht (siehe{" "}
        <a href={site.github} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
        ). Für alle übrigen vom Betreiber erstellten Inhalte und Werke auf diesen Seiten gilt das deutsche Urheberrecht. Vervielfältigung, Bearbeitung,
        Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechts bedürfen der schriftlichen Zustimmung des Erstellers. Sollten
        Urheberrechtsverletzungen bekannt werden, bitten wir um einen Hinweis und entfernen betroffene Inhalte umgehend.
      </p>
    </LegalPage>
  );
}
