import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Datenschutz",
  description: `Datenschutzerklärung gemäß DSGVO und TDDDG für ${site.name}.`,
  alternates: { canonical: "/datenschutz" },
};

const op = site.operator;
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

// Beschreibt, was der Code tatsächlich tut. Bei Änderungen an Datenflüssen (Hosting, CDN, Resolver,
// Speicherung) muss dieser Text mitgeändert werden. Keine Rechtsberatung.
export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutzerklärung" updated="Dezember 2026">
      <h2>1. Datenschutz auf einen Blick</h2>
      <p>
        Mit dieser Datenschutzerklärung informieren wir dich gemäß Art. 13 DSGVO über Art, Umfang und Zweck der Verarbeitung personenbezogener Daten beim Besuch
        von {site.name} ({site.url}). {site.name} ist darauf ausgelegt, so wenig Daten wie möglich zu erheben: Es gibt kein Benutzerkonto, keine Werbung, keine
        Tracking-Tools von Drittanbietern, keine Social-Media-Plugins und keine extern eingebundenen Schriften. Die Übertragung erfolgt verschlüsselt über HTTPS (TLS).
      </p>

      <h2>2. Verantwortlicher (Art. 4 Nr. 7 DSGVO)</h2>
      <p>
        {op.name}
        <br />
        {op.street}
        <br />
        {op.city}
        <br />
        {op.country}
        <br />
        Telefon: <a href={op.phoneHref}>{op.phoneDisplay}</a>
        <br />
        E-Mail: <a href={`mailto:${site.contact}`}>{site.contact}</a>
        <br />
        Siehe auch das <Link href="/impressum">Impressum</Link>.
      </p>

      <h2>3. Hosting und Server-Log-Dateien (ph24)</h2>
      <p>
        Diese Website wird gehostet bei Nicolas Janzen, Einzelunternehmen, handelnd als ph24 (ehemals ProHosting24), Hanauer Landstraße 328–330, 60314 Frankfurt am
        Main, Deutschland (
        <a href="https://ph24.io" {...ext}>
          ph24.io
        </a>
        ).
      </p>
      <p>
        Die Datenverarbeitung findet ausschließlich in Deutschland (EU/EWR) in nach ISO/IEC 27001 zertifizierten Rechenzentren in Frankfurt am Main (NTT Global Data
        Centers EMEA GmbH, Rechenzentrum Frankfurt 2) und Offenbach am Main (maincubes one GmbH, Rechenzentrum FRA01) statt; Netzanbindung und DDoS-Schutz erfolgen
        über SYNLINQ, Inh. Oliver Horscht (Frankfurt am Main). Mit ph24 besteht ein Vertrag zur Auftragsverarbeitung (AVV) gemäß Art. 28 DSGVO. Soweit für
        TLS-Zertifikate Let&apos;s Encrypt (Internet Security Research Group, USA) eingesetzt wird, werden ausschließlich die Domainnamen des Zertifikats und keine
        Besucherdaten übermittelt.
      </p>
      <p>
        Beim Aufruf der Website werden technisch notwendige Verbindungsdaten in Server-Log-Dateien erfasst (u. a. IP-Adresse, Datum und Uhrzeit der Anfrage,
        aufgerufene Ressource, HTTP-Statuscode, übertragene Datenmenge, Referrer-URL, Browsertyp und Betriebssystem). Rechtsgrundlage ist Art. 6 Abs. 1 lit. f
        DSGVO (berechtigtes Interesse an der technisch fehlerfreien, sicheren und stabilen Bereitstellung dieser Website) in Verbindung mit Art. 28 DSGVO.
        Protokoll- und Monitoring-Daten werden ausschließlich für Sicherheit und Fehleranalyse vorgehalten und automatisiert gelöscht (Infrastruktur-Protokolle
        maximal 14 Tage).
      </p>
      <p>
        Hinweis: Wenn du eine Suche über einen Link oder nach einem Neuladen aufrufst, steht der gesuchte Name in der Adresse (<code>/?q=name</code>) und kann
        dadurch in den Server-Protokollen erscheinen. Die Suche selbst läuft über eine <code>POST</code>-Anfrage, deren Inhalt wir nicht protokollieren.
      </p>

      <h2>4. Sicherheit und DDoS-Schutz (Cloudflare)</h2>
      <p>
        Zur Absicherung dieser Website gegen DDoS-Angriffe, schädlichen Datenverkehr und automatisierten Missbrauch sowie zur sicheren und performanten
        Auslieferung nutzen wir Dienste von Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA (EU-Ansprechpartner: Cloudflare Germany GmbH,
        Rosental 7, c/o Mindspace, 80331 München).
      </p>
      <p>
        Hierbei wird der Datenverkehr zwischen deinem Browser und unserem Server über das globale Netzwerk von Cloudflare geleitet. Cloudflare verarbeitet
        technische Verbindungsdaten (insbesondere IP-Adresse, HTTP-Header, aufgerufene URL, Zeitstempel und Sicherheitsmetadaten). Zur Erkennung und Abwehr von Bots
        oder Angriffen kann Cloudflare im Bedarfsfall technisch zwingend erforderliche Sicherheits-Cookies (z. B. <code>__cf_bm</code> oder{" "}
        <code>cf_clearance</code>) setzen.
      </p>
      <p>
        Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (überwiegendes berechtigtes Interesse an der IT-Sicherheit, Verfügbarkeit und Abwehr von Cyberangriffen)
        sowie für technisch zwingend erforderliche Sicherheits-Cookies § 25 Abs. 2 Nr. 2 TDDDG (unbedingt erforderlich für die Bereitstellung des ausdrücklich
        gewünschten digitalen Dienstes). Die Verarbeitung erfolgt auf Basis eines Auftragsverarbeitungsvertrags (Data Processing Addendum) gemäß Art. 28 DSGVO.
        Cloudflare, Inc. ist nach dem EU-US Data Privacy Framework (DPF) zertifiziert (Angemessenheitsbeschluss gemäß Art. 45 DSGVO); ergänzend sind
        EU-Standardvertragsklauseln gemäß Art. 46 Abs. 2 lit. c DSGVO vereinbart. Weitere Informationen:{" "}
        <a href="https://www.cloudflare.com/privacypolicy/" {...ext}>
          cloudflare.com/privacypolicy
        </a>
        .
      </p>

      <h2>5. Domain-Suche</h2>
      <p>Wenn du nach einem Namen suchst, verarbeiten wir den eingegebenen Namen, um festzustellen, ob die jeweilige Domain verfügbar ist:</p>
      <ul>
        <li>
          Der Name wird mit den zu prüfenden Endungen (z. B. <code>.com</code>, <code>.de</code>) an unseren Server gesendet und dort geprüft. Wir führen keinen
          Suchverlauf und ordnen Suchen keiner Person zu.
        </li>
        <li>
          Für die Prüfung fragt unser Server öffentliche DNS-Resolver (standardmäßig Cloudflare, 1.1.1.1, und Google, 8.8.8.8; je nach Konfiguration ein eigener
          Resolver) sowie die RDAP- und WHOIS-Dienste der jeweils zuständigen Registries ab. Diese Anbieter erhalten den geprüften Domainnamen und die
          IP-Adresse unseres Servers, nicht deine IP-Adresse. Cloudflare, Inc. und Google LLC (USA) sind nach dem EU-US Data Privacy Framework zertifiziert. Die
          Registries sitzen weltweit; die Abfrage erfolgt, weil sie für die Prüfung erforderlich ist (Art. 49 Abs. 1 lit. b bzw. lit. f DSGVO, soweit kein
          Angemessenheitsbeschluss besteht). Personenbezogene Daten von dir sind in diesen Abfragen nicht enthalten.
        </li>
        <li>
          Das Ergebnis jeder Domain (frei oder vergeben) wird bis zu 6 Stunden (vergeben) bzw. 10 Minuten (frei) zwischengespeichert, damit wiederholte Abfragen
          schnell sind und die Registries nicht überlastet werden. Der Cache enthält nur den Domainnamen und den Status, keine Angaben dazu, wer gesucht hat.
        </li>
        <li>
          Öffnest du die Detailansicht einer vergebenen Domain, rufen wir von der Registry öffentliche Registrierungsdaten (RDAP) ab, etwa Registrar, Datum und
          Nameserver, und halten sie bis zu 1 Stunde im Zwischenspeicher. Wir zeigen nur technische Angaben zur Domain, keine Daten zum Inhaber.
        </li>
        <li>Wir registrieren keine Domains, nach denen du suchst, und geben deine Suchen nicht weiter.</li>
        <li>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am Betrieb des Dienstes).</li>
      </ul>

      <h2>6. Missbrauchsschutz</h2>
      <p>
        Um Missbrauch und Überlastung zu verhindern, zählen wir Anfragen pro IP-Adresse in festen Zeitfenstern von einer Minute. Der Zähler wird im
        Arbeitsspeicher oder in einem Redis-Zwischenspeicher auf dem Server gehalten und verfällt nach einer Minute. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO
        (berechtigtes Interesse an Verfügbarkeit und Schutz des Dienstes und der abgefragten Registries).
      </p>

      <h2>7. Reichweitenmessung (cookielos, selbst gehostet)</h2>
      <p>
        Zur statistischen Auswertung der Seitenaufrufe nutzen wir eine selbst gehostete, cookielose Webanalyse unter <code>analytics.slxca.com</code> auf unserer
        eigenen Server-Infrastruktur in Deutschland. Es werden keine Cookies gesetzt, nichts im LocalStorage oder SessionStorage deines Geräts gespeichert,
        kein geräteübergreifendes Tracking durchgeführt und keine Daten an Dritte weitergegeben. Erfasst werden nur aggregierte Nutzungsdaten wie aufgerufene Seite,
        Referrer, grober Browser-, Geräte- und Standorttyp sowie Zeitstempel; deine IP-Adresse wird nicht dauerhaft gespeichert. Die eingegebenen Suchbegriffe
        werden nicht an die Analyse übermittelt.
      </p>
      <p>
        Da kein einwilligungsbedürftiger Zugriff auf Informationen in deiner Endeinrichtung nach § 25 Abs. 1 TDDDG erfolgt, ist kein Cookie-Banner erforderlich.
        Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer datenschutzfreundlichen Reichweitenmessung und Verbesserung des
        Angebots). Du kannst der Verarbeitung jederzeit nach Art. 21 DSGVO widersprechen, siehe Abschnitt 12.
      </p>

      <h2>8. Cookies und lokale Speicherung</h2>
      <p>
        {site.name} selbst setzt keine Cookies und speichert nichts im LocalStorage oder SessionStorage deines Browsers. Es gibt keine Tracking- oder
        Marketing-Cookies, deshalb ist kein Cookie-Banner erforderlich. Soweit Cloudflare technisch notwendige Sicherheits-Cookies setzt, ist das in Abschnitt 4
        beschrieben.
      </p>

      <h2>9. Kontaktaufnahme per E-Mail oder Telefon</h2>
      <p>
        Wenn du per E-Mail oder telefonisch Kontakt mit uns aufnimmst, verarbeiten wir die von dir übermittelten Daten (z. B. Name, E-Mail-Adresse,
        Telefonnummer, Inhalt der Nachricht) ausschließlich zur Bearbeitung deiner Anfrage und für eventuelle Anschlussfragen. Rechtsgrundlage ist Art. 6 Abs. 1
        lit. b DSGVO (sofern deine Anfrage auf einen Vertrag gerichtet ist) bzw. Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der effektiven Bearbeitung
        von Anfragen). Die Daten werden gelöscht, sobald sie für den Zweck nicht mehr erforderlich sind und keine gesetzlichen Aufbewahrungspflichten
        entgegenstehen.
      </p>

      <h2>10. Externe Links</h2>
      <p>
        Diese Website enthält einfache Hyperlinks zu externen Websites, insbesondere zu GitHub und, in der Detailansicht, zu Registraren (z. B. Cloudflare,
        Porkbun, Namecheap, Spaceship, GoDaddy). Es sind keine Affiliate-Links. Erst beim aktiven Anklicken wird eine Verbindung zu den Servern des jeweiligen
        Anbieters hergestellt; dabei erhält der Anbieter u. a. deine IP-Adresse und den Domainnamen in der Link-Adresse. Auf Art und Umfang der dortigen
        Datenverarbeitung haben wir keinen Einfluss; es gelten die Datenschutzerklärungen der Anbieter.
      </p>

      <h2>11. Speicherdauer</h2>
      <ul>
        <li>Server-Log-Dateien (Hosting): höchstens 14 Tage.</li>
        <li>Zwischengespeicherter Domain-Status: bis zu 6 Stunden (vergeben) bzw. 10 Minuten (frei).</li>
        <li>Zwischengespeicherte Registrierungsdaten der Detailansicht: bis zu 1 Stunde.</li>
        <li>Zähler zum Missbrauchsschutz: 1 Minute.</li>
        <li>Anfragen per E-Mail oder Telefon: bis zur Erledigung, danach nur, soweit gesetzliche Aufbewahrungspflichten bestehen.</li>
      </ul>

      <h2>12. Deine Rechte als betroffene Person</h2>
      <p>
        Du hast gegenüber uns jederzeit folgende Rechte hinsichtlich der dich betreffenden personenbezogenen Daten: Recht auf Auskunft (Art. 15 DSGVO),
        Berichtigung (Art. 16 DSGVO), Löschung (Art. 17 DSGVO), Einschränkung der Verarbeitung (Art. 18 DSGVO), Datenübertragbarkeit (Art. 20 DSGVO) sowie
        Widerruf einer ggf. erteilten Einwilligung mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO). Wende dich dafür an{" "}
        <a href={`mailto:${site.contact}`}>{site.contact}</a>.
      </p>
      <p>
        <strong>Widerspruchsrecht (Art. 21 DSGVO):</strong> Soweit wir personenbezogene Daten auf Grundlage unseres berechtigten Interesses nach Art. 6 Abs. 1
        lit. f DSGVO verarbeiten, hast du das Recht, aus Gründen, die sich aus deiner besonderen Situation ergeben, jederzeit Widerspruch gegen diese Verarbeitung
        einzulegen. Richte deinen Widerspruch formlos an <a href={`mailto:${site.contact}`}>{site.contact}</a>.
      </p>

      <h2>13. Beschwerderecht bei der Aufsichtsbehörde (Art. 77 DSGVO)</h2>
      <p>
        Unbeschadet eines anderweitigen verwaltungsrechtlichen oder gerichtlichen Rechtsbehelfs hast du das Recht auf Beschwerde bei einer
        Datenschutz-Aufsichtsbehörde. Zuständig für unseren Sitz ist die Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen (LDI NRW),
        Kavalleriestraße 2–4, 40213 Düsseldorf (
        <a href="https://www.ldi.nrw.de" {...ext}>
          ldi.nrw.de
        </a>
        ).
      </p>

      <h2>14. Aktualität dieser Datenschutzerklärung</h2>
      <p>
        Stand: Dezember 2026. Bei technischen Weiterentwicklungen unserer Website oder geänderten gesetzlichen Vorgaben wird diese Datenschutzerklärung
        entsprechend aktualisiert.
      </p>
    </LegalPage>
  );
}
