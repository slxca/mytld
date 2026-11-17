# REDESIGN – my.tld × instantdomainsearch

**Ziel:** Die Dichte und Geschwindigkeit von instantdomainsearch.com (IDS) mit der Ruhe von my.tld verbinden. Das Ergebnis soll sich wie ein Werkzeug anfühlen, nicht wie eine Landingpage.

**Leitsatz:** *Dicht, aber leise.* Viele Informationen auf einen Blick, aber mit wenig Farbe, wenig Rahmen und ohne Marketing.

**Status (17.11.2026):** Phasen 0–6 umgesetzt. Lighthouse (hell und dunkel): Accessibility 100, Best Practices 100, SEO 100, Performance 95–96.

---

## 1. Design-Prinzipien

| Prinzip | Von IDS übernommen | my.tld-Dreh |
|---|---|---|
| **Suche ist die App** | Suchfeld immer oben, sticky, Fokus beim Laden | `/` fokussiert, `Esc` leert, Logo setzt zurück |
| **Dichte** | Mehrspaltiges Raster mit 4 Spalten × n Zeilen, kompakte Zeilen von ~28 px | Statusfarbe nur als Punkt und Button, kein farbiger Hintergrund |
| **Sofort-Feedback** | Ergebnisse beim Tippen | Zeilen-Skeleton → Status springt live um |
| **Ein Hero** | Exakter Treffer groß oben | Mit Ehrlichkeits-Badge („von Registry bestätigt“) |
| **Zähler als Filter** | Chips „Available 63 · Taken 9“ | Chips: Frei · Vergeben · Unverifiziert · Favoriten |
| **Dark first** | Dunkler Grund, farbige Akzente | Hell und dunkel gleichwertig, mit Umschalter |
| **Kein Lärm** | — (IDS hat viele Mega-Menüs) | Keine Mega-Menüs, kein Tracking, kein Captcha |

---

## 2. Design-System

### 2.1 Tokens (`globals.css`)

- **Farben (dunkel / hell):**
  - `--bg` #0b0b0c / #fafafa
  - `--surface` #141416 / #fff
  - `--border` #222 / #e6e6e6
  - `--text` #ededed / #111
  - `--muted` #8a8a8a
- **Status:**
  - `--ok` grün #22c55e
  - `--taken` rot #ef4444
  - `--unknown` amber #f59e0b
  - `--fav` violett #a78bfa
  - Status-Buttons bekommen 12 % Alpha-Hintergrund und volle Textfarbe, so wie bei IDS.
- **Primär:** ein einziger Akzent, Blau #3b82f6, nur für die Hauptaktion („Registrieren“).
- **Typo:** Inter bzw. Geist Sans mit Geist Mono für Domains.
  - Größen: 12 / 13 / 14 / 20 / 32 / 44.
  - Domains in der Ergebnisliste in Mono, 13 px.
- **Radius:** 6 px für Buttons und Chips, 10 px für Cards.
- **Abstände:** 4er-Raster. Die Zeilenhöhe der Ergebnisse ist 32 px.
- **Bewegung:** 120 ms ease-out. Statuswechsel wird mit einem Farb-Fade angezeigt, nichts springt.

### 2.2 Komponenten (neu bzw. überarbeitet)

| Komponente | Beschreibung |
|---|---|
| `CommandBar` | Sticky-Suchfeld im Header mit Clear-Button, Spinner und Tastatur-Hinweis `/` |
| `ModeTabs` | Suche · Endungen · Bulk · (Generator, später), alle mit `?q=` verlinkt |
| `HeroResult` | Großer Domainname mit Status-Badge, Aktionen (Favorit, Kopieren, WHOIS, Registrieren ▾) und Quelle (DNS/RDAP/WHOIS) |
| `StatusChips` | Zähler pro Status, klickbar als Filter, dazu Sortierung (Relevanz / A–Z / Status) |
| `ResultGrid` | 1–4 Spalten responsiv, virtualisiert, jede Zeile mit Punkt, Domain, Status-Button und ▾ |
| `RegistrarMenu` | Dropdown mit Registraren und Preisen (Platzhalter, bis die Registrar-API läuft) |
| `DomainSheet` | Seitenpanel bei Klick auf eine Domain: RDAP/WHOIS-Daten, Erstell- und Ablaufdatum, Nameserver, Favorit |
| `Toast` | Bestätigungen und Fehler (kopiert, gespeichert, Rate-Limit) |
| `Kbd`, `Badge`, `Chip`, `Menu`, `Sheet`, `DataTable`, `StatCard`, `Sparkline` | Gemeinsame UI-Basis für App, Account und Admin |

---

## 3. Landingpage / Suche (`/`)

### 3.1 Leerzustand (ohne Query)

```
┌──────────────────────────────────────────────────────────────┐
│ ◆ my.tld        [  Domain suchen …                  / ]  ☾  ⓤ │  ← sticky Header
├──────────────────────────────────────────────────────────────┤
│                                                              │
│          Finde deine Domain. In Millisekunden.               │  ← 44 px, eine Zeile
│     800+ Endungen · ehrlich geprüft · kein Tracking          │  ← muted
│                                                              │
│     [ ███████████ großes Suchfeld ██████████████ ]           │  ← Autofocus
│      Beispiele: bright · nook.studio · getlaunch             │  ← klickbar
│                                                              │
│  ┌ Live-Demo ────────────┐ ┌ Endungen ──────────────────┐    │  ← 2 Cards, echte Daten
│  │ ● wickedfast.com  ✕   │ │ .com .de .io .ai .dev …    │    │
│  │ ● wickedfast.io   ✓   │ │ → alle 1.400 Endungen      │    │
│  └───────────────────────┘ └────────────────────────────┘    │
│                                                              │
│  So funktioniert's (3 Schritte, eine Zeile) · Coming soon    │
│  FAQ (Akkordeon, 4 Fragen)                                   │
└──────────────────────────────────────────────────────────────┘
```

- Das große Suchfeld wandert beim ersten Tastendruck in den Header (Shared-Layout-Animation). Der Inhalt darunter wird durch die Ergebnisse ersetzt.
- **Keine** Feature-Grids mit Icons und **kein** „Get started“-Button.

### 3.2 Ergebniszustand (`/?q=brightnook`)

```
┌──────────────────────────────────────────────────────────────┐
│ ◆  [ brightnook                          ✕ ]           ☾  ⓤ  │
│    Suche · Endungen · Bulk                                   │
├──────────────────────────────────────────────────────────────┤
│  brightnook.com                    ☆ ⧉ WHOIS  [Registrieren ▾]│  ← Hero
│  ● Vergeben · bestätigt via RDAP · vor 2 s                   │
├──────────────────────────────────────────────────────────────┤
│  25 Endungen  ━━━━━━━━━━━━ 100 %   [Frei 18][Vergeben 6][? 1] │
├──────────────────────────────────────────────────────────────┤
│ ● brightnook.de   [Frei ▾] ● brightnook.io [Frei ▾] …        │  ← 4 Spalten
│ ● brightnook.net  [Vergeben] …                               │
│ …                                                            │
│  [ Alle 1.400 Endungen prüfen ]                              │
├──────────────────────────────────────────────────────────────┤
│  Vorschläge:  getbrightnook.com ✓ · brightnookhq.com ✓ · …   │
└──────────────────────────────────────────────────────────────┘
```

**Verhalten:**
- **Query in der URL:** `/?q=` per `router.replace` mit 150 ms Debounce.
- **Suche beim Tippen:** Der alte Stream wird per `AbortController` abgebrochen.
- **Reihenfolge der Ergebnisse:**
  1. Favoriten
  2. Geo-TLD (z. B. `.de` aus der IP)
  3. Top 25
  4. Rest (über den Button)
- **Fortschrittsbalken:** wie bei IDS ein dünner Balken neben dem Zähler.
- **Unverifiziert:** amber mit Tooltip „Registry hat nicht geantwortet“ und Button **Erneut prüfen**.
- **Klick auf eine Domain** öffnet das `DomainSheet` (Desktop rechts, Mobil als Bottom-Sheet).

**Tastatur:**
- `/` fokussiert die Suche.
- `↑↓` navigiert durch die Ergebnisse.
- `Enter` öffnet das Sheet.
- `f` setzt einen Favoriten.
- `c` kopiert.

**Mobil:** eine Spalte, Chips horizontal scrollbar, Hero kompakt.

### 3.3 Weitere öffentliche Seiten

- **`/tlds`:** gleiche `DataTable`-Optik wie im Admin, mit Legende für die Punkte. Das war ein offener Punkt.
- **`/bulk`:** Textarea mit einer Domain pro Zeile, danach das `ResultGrid` und CSV-Export.
- **Footer:** einzeilig mit Endungen · Impressum · Datenschutz · GitHub · © Jahr.

---

## 4. Account-Management (`/account`)

Layout: **linke Sub-Navigation** (Desktop) bzw. Tabs (Mobil), rechts der Inhalt in Cards mit max. 720 px Breite.

```
Account
├─ Profil          Avatar, Name, E-Mail, verbundene Logins (GitHub/Google/E-Mail)
├─ Favoriten       DataTable: Domain/TLD · Typ · hinzugefügt · Live-Status · Aktionen
│                  Bulk-Aktionen: prüfen, entfernen, CSV-Export
├─ Einstellungen   Theme · Sprache · Standard-TLD-Liste · Geo-Ranking an/aus
└─ Daten & Datenschutz
                   Datenexport (JSON) · letzte Anmeldung · Konto löschen (Danger-Zone)
```

- **Favoriten zeigen den Live-Status** (wieder frei? → grüner Punkt). Das ist die Vorstufe zu „Domain Watching“.
- **Konto löschen:** Bestätigung per Eingabe des Domainnamens „mytld.dev“ bzw. der E-Mail, so wie heute, nur visuell als rote Danger-Card.
- **Toasts** für Speichern, Export und Fehler.
- **User-Menü im Header:** Avatar ▾ → Favoriten · Account · Admin (nur Staff) · Theme · Abmelden.

---

## 5. Admin-Dashboard (`/admin`)

Eigene App-Shell mit **linker Sidebar** und dichter, tabellarischer IDS-Optik.

```
┌────────┬─────────────────────────────────────────────────────┐
│ my.tld │  Übersicht                       [24 h|7 T|30 T]    │
│ admin  ├─────────────────────────────────────────────────────┤
│        │ [Suchen 12.4k ▲8%] [Checks 310k] [Nutzer 842] [p95 380ms] │
│ ▸ Übersicht ├────────────────────────────────────────────┤
│ ▸ Nutzer │  Suchen pro Tag (Area-Chart)                    │
│ ▸ Engine │  Quellen-Mix: Cache/DNS/RDAP/WHOIS (Stacked Bar)│
│ ▸ Audit-Log │ Top-TLDs · Rate-limitierte Registries (Tabelle)│
└────────┴─────────────────────────────────────────────────────┘
```

| Bereich | Rolle | Inhalt |
|---|---|---|
| **Übersicht** | analyst+ | KPI-Karten mit Sparkline, Suchen pro Tag, Quellen-Mix, Top-TLDs, Anmeldungen |
| **Engine** (neu) | analyst+ | Registry-Status: Host · RPS aktuell · 429-Zähler · Cooldown bis · p95. Cache-Trefferquote. Daraus wird sichtbar, wo Identity Digital oder Google drosseln. |
| **Nutzer** | admin | `DataTable` mit Suche, Filter (Rolle, gebannt), Sortierung, Paginierung. Zeile → Sheet mit Details und Aktionen (Rolle, Bann mit Grund, Löschen). |
| **Audit-Log** | admin | Chronologisch mit Filter nach Admin/Aktion |

- **Gefährliche Aktionen** brauchen einen Bestätigungsdialog und lösen einen Toast aus.
- Analysten sehen die Nutzer-Navigation nicht (statt 404).
- Charts: ein leichtgewichtiges SVG (eigene Sparkline/Area) oder Recharts. Alles läuft serverseitig, kein Client-Tracking.

---

## 6. Technischer Umsetzungsplan

| Phase | Inhalt | Dateien (grob) |
|---|---|---|
| **0 Fundament** | Tokens, Theme-Umschalter (`next-themes` o. ä.), Basiskomponenten, Toasts (`sonner`) | `globals.css`, `components/ui/*` |
| **1 Suche** | `CommandBar`, URL-Query, Suche beim Tippen, `HeroResult`, `StatusChips`, `ResultGrid` mit 4 Spalten, Tastatur | `search.tsx`, `results.tsx` → aufteilen in `components/search/*` |
| **2 Detail** | `DomainSheet` mit RDAP-Details (neue Route `GET /api/domain/[name]`), `RegistrarMenu` | Engine: `engine.details(domain)` neu |
| **3 Landing** | Leerzustand, Live-Demo-Card, `/tlds`-Legende, `/bulk` | `page.tsx`, `home-info.tsx` |
| **4 Account** | Sub-Navigation, Favoriten-Tabelle mit Live-Status, Einstellungen | `app/account/*` → Layout und Unterseiten |
| **5 Admin** | Shell mit Sidebar, KPI-Karten, Charts, Engine-Seite (Metriken aus Redis), Nutzer-DataTable mit Sheet, Audit-Log | `app/admin/*`, `lib/stats.ts`, Engine-Hook `onMetric` |
| **6 Feinschliff** | Animationen, Mobile-QA, A11y (Fokusringe, ARIA für Grid und Live-Region), Lighthouse ≥ 95 | — |

**Neue Abhängigkeiten (minimal):** `sonner` (Toasts) und optional `recharts`. Kein UI-Kit-Monolith.

**Akzeptanzkriterien:**
- Das erste Ergebnis ist bei einem Cache-Treffer in unter 150 ms sichtbar.
- Kein Layout-Shift beim Streamen.
- Alle Seiten funktionieren in Hell und Dunkel, mobil und per Tastatur.
- Kein externes Tracking, die CSP bleibt unverändert streng.

---

## 7. Bewusst nicht übernommen

Mega-Menüs, Live-Listen und Trends, Bewertung, Markenrecherche, Captcha, Zähler „Domains Searched“, Sprachauswahl jenseits von DE/EN. Begründung siehe `docs/competitor-instantdomainsearch.md`.
