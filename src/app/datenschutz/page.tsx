import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Datenschutz",
  alternates: { canonical: "/datenschutz", languages: { en: "/privacy" } },
};

// Beschreibt, was der Code tatsächlich tut. Vor dem Launch prüfen lassen, keine Rechtsberatung.
export default function DatenschutzPage() {
  const op = site.operator;
  const mail = <a href={`mailto:${site.contact}`}>{site.contact}</a>;

  return (
    <LegalPage title="Datenschutzerklärung" updated="November 2026" lang="de" alternate="/privacy">
      <p>
        my.tld ist darauf ausgelegt, so wenig Daten wie möglich zu erheben. Es gibt keine Werbung, keine Analyse-Tools und keine Tracker von Drittanbietern. Hier steht,
        welche Daten wir verarbeiten und warum.
      </p>

      <h2>Verantwortlicher</h2>
      <p>
        {op.name}, {op.street}, {op.city}, Deutschland. Siehe <Link href="/impressum">Impressum</Link>. Kontakt: {mail}.
      </p>

      <h2>Domain-Suchen</h2>
      <ul>
        <li>
          Die gesuchten Namen werden an öffentliche DNS-Resolver (Cloudflare, Google) sowie an die RDAP- und WHOIS-Dienste der zuständigen Registries übermittelt. Nur
          so lässt sich feststellen, ob eine Domain verfügbar ist.
        </li>
        <li>
          Der Status jeder Domain (frei/vergeben) wird bis zu 6 Stunden zwischengespeichert, damit wiederholte Abfragen schnell sind. Dieser Cache speichert nicht, wer
          gesucht hat, und wir führen keinen Suchverlauf.
        </li>
        <li>Wir verkaufen deine Suchen nicht, geben sie nicht weiter und nutzen sie nicht selbst. Wir registrieren keine Domains, nach denen du suchst.</li>
        <li>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am Betrieb des Dienstes).</li>
      </ul>

      <h2>Missbrauchsschutz</h2>
      <p>
        Um Missbrauch zu verhindern, zählen wir Anfragen pro IP-Adresse in festen Zeitfenstern von einer Minute. Der Zähler wird im Arbeitsspeicher gehalten und
        verfällt nach einer Minute. Für Anmelde-E-Mails gilt zusätzlich ein Zähler pro IP-Adresse und pro E-Mail-Adresse, der nach zehn Minuten verfällt.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.
      </p>

      <h2>Favoriten</h2>
      <ul>
        <li>Ohne Anmeldung: Favoriten und letzte Suchen werden nur im lokalen Speicher deines Browsers abgelegt und verlassen dein Gerät nicht.</li>
        <li>
          Mit Anmeldung: Favoriten werden in unserer Datenbank gespeichert und deinem Konto zugeordnet, damit du sie auf allen Geräten nutzen kannst. Du kannst sie
          jederzeit entfernen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung des gewünschten Dienstes).
        </li>
      </ul>

      <h2>Konto und Anmeldung</h2>
      <ul>
        <li>Ein Konto ist freiwillig. Wenn du dich anmeldest, speichern wir deine E-Mail-Adresse und, sofern der Anbieter sie übermittelt, deinen Namen und dein Profilbild.</li>
        <li>
          <strong>E-Mail-Link:</strong> Die Anmelde-E-Mail versenden wir über Resend (Resend, Inc., USA). Resend verarbeitet deine E-Mail-Adresse, um die Nachricht
          zuzustellen.
        </li>
        <li>
          <strong>GitHub / Google:</strong> Wenn du dich über einen dieser Anbieter anmeldest, wirst du dorthin weitergeleitet und wir erhalten dein Basisprofil. Es
          gelten zusätzlich die Datenschutzbestimmungen des jeweiligen Anbieters.
        </li>
        <li>Übermittlungen in die USA erfolgen je nach Anbieter auf Grundlage des EU-US Data Privacy Framework oder von Standardvertragsklauseln.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Wir setzen nur Cookies, die für die Anmeldung technisch notwendig sind: ein Sitzungs-Cookie und kurzlebige Sicherheits-Cookies (CSRF, Callback). Es gibt keine
        Tracking- oder Marketing-Cookies und deshalb auch keinen Cookie-Banner.
      </p>

      <h2>Hosting</h2>
      <p>
        Der Dienst läuft auf Servern der Hetzner Online GmbH in Deutschland. Beim Aufruf der Website übermittelt dein Browser technische Daten (z. B. IP-Adresse,
        User-Agent, Zeitpunkt der Anfrage). Diese Daten sind für die Auslieferung der Website erforderlich und werden nicht zur Profilbildung genutzt.
      </p>

      <h2>Nutzungsstatistik</h2>
      <p>
        Wir zählen, wie viele Suchen und Domain-Prüfungen pro Tag stattfinden. Das sind anonyme Summen ohne Namen, IP-Adressen oder Nutzer-IDs, die nach 40 Tagen
        gelöscht werden. Administratoren sehen nur zusammengefasste Werte (Anzahl der Nutzer, Registrierungen, beliebte Endungen), nie einzelne Suchen.
      </p>

      <h2>Sperrung von Konten</h2>
      <p>
        Um Missbrauch zu verhindern, können wir Konten sperren. Administrative Aktionen an Konten (Rollenänderungen, Sperrungen, Löschungen) werden in einem internen
        Protokoll mit handelndem Administrator, betroffenem Konto und Zeitpunkt festgehalten. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.
      </p>

      <h2>Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung, auf Datenübertragbarkeit sowie ein Widerspruchsrecht (Art. 15–21
        DSGVO). Angemeldete Nutzer können die häufigsten davon selbst auf der <Link href="/account">Kontoseite</Link> wahrnehmen: alle gespeicherten Daten als JSON
        herunterladen oder das Konto samt aller Favoriten sofort löschen. Für alles Weitere schreib an {mail}. Außerdem hast du das Recht, dich bei einer
        Datenschutz-Aufsichtsbehörde zu beschweren.
      </p>
    </LegalPage>
  );
}
