# Wettbewerbsanalyse: instantdomainsearch.com

Stand: 17.11.2026. Analysiert per Browser und Netzwerk-Mitschnitt einer Suche nach `brightnook`.

---

## 1. Wie ihre Search Engine funktioniert

Laut FAQ und Netzwerkverkehr nutzen sie **keine Live-Lookups für die meisten Domains**, sondern einen **vorberechneten Index aus Zone-Files**.

### Pipeline (beobachtet)

| # | Request | Zweck |
|---|---------|-------|
| 1 | `GET /services/zone-names/<label>?tlds=…&limit=144&country=DE&city=Rheine&hash=…` | Lookup im **Zone-File-Index** (CZDS). Antwortet sofort mit `isRegistered`, `isRegisteredAsOf` (gestriges Datum), `rank`, `words`, `markets` (Aftermarket-Preise), `etldCount`. |
| 2 | `GET /services/dns-names/<label>?…` | Parallel dasselbe für TLDs **ohne Zone-File-Zugang** (ccTLDs wie .de, .io, .ai, .co, .me) → DNS-basierter Index. |
| 3 | `POST /services/query-dns` | Live-DNS-Abfrage für die Namen, die im Index „frei“ sind, z. B. `{label:"brightnook", tld:"de", isRegistered:false}`. |
| 4 | `POST /services/verisign/check` | **Live-EPP-Check bei VeriSign** für `.com/.net`, die nicht im Zone-File stehen (fängt frisch registrierte + `serverHold`-Namen ab). Für .de kam `availability: "unknown"`. |
| 5 | `GET /services/extension-fix/<label>?filter=remove_registered,remove_aftermarkets` | Vorschläge mit freien Varianten (Domain-Hacks, andere TLDs). |
| 6 | `GET /services/spell/<label>` | Rechtschreib-/Wortzerlegung: `{words:["bright","nook"], suggestion:null, took_us:1503}`. |
| 7 | `GET /services/check?names=get…,my…,…team` | Batch-Check generierter Präfix/Suffix-Varianten (`get`, `my`, `-team`). |
| 8 | `POST /zap/v1/rows` | Analytics/Event-Tracking. |

### Kernerkenntnisse

- **Zone-Files sind der Speed-Trick.** Sie laden jede Nacht die Zone-Files (VeriSign + CZDS für gTLDs), indexieren sie und betreiben den Index in mehreren Rechenzentren. Eine Suche ist also ein **Index-Lookup (µs)**, keine Netzwerkabfrage.
- **Gestaffelte Wahrheit:** erst der Index (sofort), danach Live-DNS bzw. Live-EPP zur Bestätigung. Ergebnisse werden in der UI nachträglich korrigiert.
- **Ranking:** Jede TLD hat einen `rank` (gemischt aus Popularität und Geo-Position). Die Standortparameter `country=DE&city=Rheine` sorgen dafür, dass `.de` auf Platz 2 steht. Geo-IP steuert also die TLD-Reihenfolge.
- **Request-Signatur:** Der Parameter `hash=` ist ein Anti-Scraping-Token. Zusätzlich wird reCAPTCHA geladen.
- **Ehrlichkeit:** Für ccTLDs ohne Zone-File verlassen sie sich auf DNS (NXDOMAIN ⇒ „Continue“). **Unser Ansatz ist hier genauer**, weil wir für „verfügbar“ eine Registry-Bestätigung verlangen.
- **Monetarisierung:** Affiliate-Links zu Registraren (GoDaddy, Namecheap, Hostinger, Domain.com, Sedo) und Aftermarket-Preise (Afternic).

---

## 2. Funktionen, die wir übernehmen sollten

### Must-have (direkter Mehrwert, passt zum minimalistischen Produkt)

1. **Search-as-you-type mit Debounce** – Ergebnisse erscheinen beim Tippen, ohne Enter.
2. **Query in der URL (`/?q=name`)** – teilbar, Back-Button funktioniert, SEO-fähig.
3. **Geo-basiertes TLD-Ranking** – die ccTLD des Nutzers (über die IP) automatisch nach oben, z. B. `.de` für DE. Wir haben die Client-IP bereits.
4. **Status-Zähler als Filter-Chips** – „Verfügbar 63 · Vergeben 9 · Unverifiziert n“, per Klick filterbar.
5. **Hero-Ergebnis für die exakte `.com`/Top-Domain** – große Anzeige oben mit Status und Hauptaktion.
6. **„Registrieren bei …“-Dropdown** pro verfügbarer Domain mit mehreren Registraren und Preisen. Das ist außerdem eine spätere Einnahmequelle über Affiliate-Links.
7. **Kopieren / Teilen / Speichern** pro Domain. Favoriten haben wir schon; Copy-URL fehlt noch.
8. **Wortzerlegung + Tippfehlervorschlag** („Meintest du …?“) – günstig umzusetzen mit Wortliste + Edit-Distance.
9. **Vorschläge für Varianten** – `get…`, `…app`, `…hq`, Bindestrich-Versionen. Nur freie Treffer anzeigen.
10. **WHOIS/RDAP-Detailansicht** für vergebene Domains (Registrar, Erstellt-/Ablaufdatum). Die RDAP-Daten haben wir bereits.
11. **Bulk-Suche** – Liste von Domains einfügen und alle prüfen. Unsere Engine `checkMany` kann das schon.
12. **Hell/Dunkel-Umschalter** in der UI (nicht nur über die Systemeinstellung).

### Nice-to-have (später, ggf. „Coming soon“)

13. **MCP-Server / Public API** – sie bieten einen „Domain search MCP“ an. Passt zu unserem geplanten Public API und zur Open-Source-Engine.
14. **Domain Watching / Ablauf-Alarm** – steht bei uns schon als „Coming soon“.
15. **Aussprache-Button** (Text-to-Speech). Kostet nichts dank der Web Speech API, ist aber Spielerei.
16. **TLD-Detailseiten** (`/tlds/ai`) für SEO, z. B. „.ai Domains suchen“.
17. **Domain-Generator** (KI-/Wortkombinationen) als eigener Tab.

---

## 3. Overbloat – nicht übernehmen

| Feature | Warum weglassen |
|---|---|
| Live lists, Domain trends, Time machine, Domain directory | Content-Marketing für SEO, kein Produktkern |
| Domain appraisal (Bewertung) | Ungenau und erfordert ML/Marktdaten |
| Trademark search | Rechtlich heikel, fremde Datenquelle |
| Expired domains, Premium/Aftermarket-Marktplatz | Eigener Geschäftsbereich mit Datenlizenzen |
| Business name generator **und** Domain generator **und** Reverse dictionary | Drei Varianten derselben Idee. Höchstens eine davon. |
| Domain age checker | Ist nur ein Teil der WHOIS-Ansicht |
| Guides, Research-Blog | Marketing |
| reCAPTCHA + Request-Hash | Für uns reicht das Rate-Limit. Captchas widersprechen „minimalistisch“. |
| Sprachauswahl mit vielen Sprachen | DE/EN reicht |
| Tracking (`/zap/v1/rows`), Zähler „500.000.000 Domains Searched“ | Datenschutz ist unser Differenzierungsmerkmal |
| Mega-Menüs (Explore / Resources / Company) | Gegenteil unseres produkt-zentrierten UIs |

---

## 4. Wie wir unsere Engine verbessern können

Sortiert nach Wirkung pro Aufwand.

### 4.1 Zone-File-Index (größter Hebel)

- **ICANN CZDS** (czds.icann.org) gibt nach Antrag kostenlos tägliche Zone-Files für **~1.100 gTLDs**. Die Ausnahmen sind .com/.net (VeriSign, eigener Vertrag, ebenfalls kostenlos) und ccTLDs.
- Nächtlicher Job: Zone-Files laden, dann **nur die Second-Level-Labels** (Domains mit NS-Records) in eine kompakte Struktur schreiben.
  - Optionen: Redis-Set pro TLD, Postgres-Tabelle mit Hash-Index, oder ein **Binary-Fuse/Bloom-Filter pro TLD** im RAM. .com hat ~160 Mio. Namen, das sind bei 1 % Fehlerrate etwa 200 MB.
- Neuer Ablauf: **Index-Treffer ⇒ vergeben (sofort, ohne Netzwerk)**. Kein Treffer ⇒ wie bisher DNS → RDAP zur Bestätigung.
- Effekt: Die meisten „vergeben“-Ergebnisse brauchen **0 Netzwerk-Requests**. Die RDAP-Last sinkt stark, ebenso Rate-Limit-Probleme mit Identity Digital und Google.
- In der Engine als optionales Plugin umsetzen: `createEngine({ zoneIndex })`, damit das npm-Paket schlank bleibt.

### 4.2 Gestaffelte Antworten (Optimistic UI)

Wir streamen bereits. Neu wäre ein **zweiphasiger Status**:
1. `indexed` (aus dem Zone-Index oder Cache, sofort angezeigt, dezent markiert);
2. `verified` (nach RDAP/EPP aktualisiert).

Neues Feld: `DomainResult.confidence: "index" | "dns" | "registry"`. Das UI zeigt „prüfe …“ nur, wenn noch nichts bekannt ist.

### 4.3 Search-as-you-type mit Prefetch

- Debounce von ~120 ms; laufende Requests per `AbortController` abbrechen (`signal` wird schon unterstützt).
- **Top-TLDs zuerst** in einem kleinen Batch (fühlt sich schneller an), die restlichen danach.
- Auf dem Server **Request-Coalescing über Nutzer hinweg**: `askRegistryOnce` gibt es schon prozessweit. Für mehrere Instanzen ein Redis-Lock auf `pending:<domain>`.

### 4.4 Geo-Ranking

`rankTlds(tlds, { country })`: die ccTLD des Landes plus regional beliebte TLDs nach oben. Das Land kommt aus dem Header `cf-ipcountry` oder einer GeoIP-DB (MaxMind GeoLite2). Die Funktion gehört in `@mytld/engine/tlds`, weil sie im Browser laufen kann.

### 4.5 EPP statt RDAP für .com/.net (optional)

VeriSign stellt registrierten Partnern einen EPP-`check` bereit. Sie nutzen ihn, aber für uns gilt:
- Er setzt eine Registrar-Akkreditierung oder einen Reseller-Zugang voraus (z. B. über die API von OpenSRS oder Namecheap).
- Bis dahin reicht RDAP von VeriSign (`rdap.verisign.com`), das bisher keine harten Rate-Limits zeigt.

### 4.6 Registrar-Verfügbarkeits-APIs als dritte Quelle

Die APIs von Namecheap, Porkbun und Dynadot liefern `available` plus **Preis**, auch für ccTLDs ohne RDAP (.de-Preise, Premium-Erkennung). Dafür als dritten Fallback einen pluggable `registrarCheck` hinter RDAP/WHOIS einbauen. Das löst gleichzeitig unseren Zustand „Unverifiziert“ für .ch, .li und .io.

### 4.7 Premium-Erkennung

Viele „freie“ Namen sind Registry-Premium-Domains (teuer). Die Registrar-API bzw. EPP-Fee-Extension liefert das Flag `premium`. So vermeiden wir irreführende Ergebnisse wie „verfügbar für 10 €“, wenn der echte Preis bei 2.000 € liegt.

### 4.8 Kleinere Punkte

- Positive Cache-TTL für **vergeben** auf 24 h erhöhen; bei Zone-Index-Treffern lieber über das Index-Datum invalidieren.
- **Negative Antworten** (verfügbar) nur 5–10 min cachen (passt so).
- Engine-Metriken (`onMetric`-Hook) für Latenz pro Quelle, damit Engpässe sichtbar werden.
- Eigener **Unbound-Resolver** auf dem Hetzner-Server statt 1.1.1.1/8.8.8.8: weniger Latenz, keine fremden Rate-Limits.

---

## 5. Unser Vorteil gegenüber ihnen

- **Ehrliche Ergebnisse:** „Verfügbar“ erst nach Bestätigung durch die Registry; sie verlassen sich bei ccTLDs auf DNS.
- **Open-Source-Engine** (`@mytld/engine`), die sie nicht haben.
- **Kein Tracking, kein Captcha, DSGVO-konform**, gehostet in Deutschland.
- **Ruhiges UI** ohne Mega-Menüs und Marketing-Seiten.

**Empfohlene Reihenfolge:**
1. URL-Query, Search-as-you-type, Status-Chips, Geo-Ranking (Frontend, schnell erledigt).
2. CZDS-Zone-Index (Engine, größter Effekt auf Geschwindigkeit und Rate-Limits).
3. Registrar-API-Fallback mit Preisen und Premium-Flag.
4. Bulk-Suche und WHOIS-Detailansicht.
5. Public API / MCP.
