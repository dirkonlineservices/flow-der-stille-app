# Flow der Stille – Projektregeln & Richtlinien für Claude

## 0. AKTUELLER PROJEKT- & LAUNCH-STATUS (STAND: 08.11.2026)
> ### 🚀 LIVE-STATUS: MEILENSTEIN ERREICHT!
> - **App Store Status**: **Version 1.0 ist OFFIZIELL GENEHMIGT & LIVE IM APPLE APP STORE!**
>   - **Live-URL**: https://apps.apple.com/us/app/flow-der-stille-selbsthypnose/id6821544372
>   - **App Apple-ID**: `6821544372`
>   - **Bundle-ID**: `app.flowderstille.de`
> - **Aktuelles Update (Version 1.0.1, Build 28)**:
>   - Befindet sich in der **Apple-Prüfung (Warten auf Prüfung)**.
>   - Enthält das neue maßgeschneiderte Marken-AppIcon (warmer Beige-Hintergrund `#F5F5F0` & Salbeigrün-Linien).
>   - Enthält serverseitige Kaufprüfung über Apple App Store Server API (`verify-apple-purchase`), natives StoreKit „Käufe wiederherstellen“ und DSGVO „Konto löschen“.
> - **Xcode Cloud**: Automatische Startbedingung („Zweigänderungen“) in App Store Connect wurde **erfolgreich entfernt**. Pushes auf GitHub (`main`) lösen **keine automatischen Fehl-Builds** mehr aus! Builds werden ausschließlich manuell vom User im Web gestartet.
> - **Typografie & SEO**: Vollständige Bereinigung aller sichtbaren `&` und `&amp;` durch das ausgeschriebene deutsche Wort **„und“** abgeschlossen. Wichtige SEO-Keywords werden gestärkt.
> - **Kontrast & Barrierefreiheit**: Richtlinie 9 fest verankert (WCAG-AA-Kontrast, Überschriften in Schwarz/Anthrazit, striktes Verbot fehlerhafter `dark:` Textklassen auf hellen Containern).
> - **Geschäftliches & Verträge**:
>   - Bankkonto für Auszahlungen (EUR / USD) aktiv.
>   - Vertrag für gebührenpflichtige Apps aktiv.
>   - US-Steuerformulare (Form W-8BEN & Foreign Status) vollständig übermittelt & aktiv (0 % US-Quellensteuer gem. Doppelbesteuerungsabkommen).
> - **EU-DSA-Händlerverifizierung übermittelt.**
> - **🎄 24-Tage Adventskalender („24 Tage Innehalten“)**:
>   - Komplett überarbeitet: Traditionelles 24-Türchen-Raster ohne inhaltliche Vorschau im geschlossenen Zustand.
>   - Zeitbasierte Sperre (öffnet sich erst am jeweiligen Tag im Dezember oder rückwirkend; freundlicher Hinweis für zukünftige Tage; Admin-Testschalter zum Testen aller Tage).
>   - Resend E-Mail-Erinnerung (`AdventEmailReminder`) mit DSGVO-konformem Double-Opt-In für morgendliche Benachrichtigungen.
>   - Plattformweiche für iOS/Android App im Pop-Up (`AdventskalenderPromo` leitet App-Nutzer sauber mit „Im Browser öffnen“ auf die mobile Webansicht).
>   - Aktuell geschützt im internen Admin-Vorschaumodus.
> - **Branch**: `main` (immer up to date mit `origin/main`).

---

## 1. RECHTLICHE TERMINOLOGIE: AUSSCHLIESSLICH "SELBSTHYPNOSE"
- **STRIKTE PFLICHT**: Es darf überall (Webseite, App, Shop, Metadaten, FAQ, Produktbeschreibungen, SEO, Social Media) **NUR "Selbsthypnose" bzw. "Selbsthypnosen"** heißen.
- **ABSOLUTES VERBOT**: Niemals das Wort "Hypnose" oder "Hypnosen" isoliert verwenden.
- **Rechtlicher Hintergrund**: Flow der Stille bietet **keine** therapeutischen oder medizinischen Hypnosen an, sondern ausschließlich geführte Selbsthypnosen zur Eigenanwendung zur mentalen Entspannung, Schlaf- und Stressreduktion für gesunde Menschen.

## 2. AUDIO-NUTZUNG: REINES STREAMING (KEIN MP3-DOWNLOAD)
- Sämtliche Produkte werden ausschließlich zum **Streaming im Web-Player oder in den nativen Apps (iOS & Android)** angeboten.
- Nahtlose Hintergrund-Wiedergabe bei gesperrtem Bildschirm (Lockscreen-Controls).
- Niemals von "MP3-Download", "Download auf die Festplatte" oder "Offline-Download als MP3" sprechen.

## 3. KEIN SLEEPTIMER
- Die App und der Web-Player besitzen keinen Sleeptimer (Schlaf-Timer). Dies niemals bewerben oder implementieren.

## 4. RUHE-SHOP STATT "PREMIUM" / KEIN ABO
- Die frühere Bezeichnung "Premium" wurde durch **"Ruhe-Shop"** ersetzt.
- **Faires Modell**: Einmalkäufe ab 1,99 €, kein Abonnement, keine versteckten Kosten.
- Die App selbst ist kostenlos (0 €) mit sofort nutzbaren Vollversionen (Herzöffnung, Tiefer Schlaf, Atemübung, PMR).

## 5. PRODUKTKATALOG & MAPPING (11 IN-APP-KÄUFE)
Alle Store-IDs sind 1:1 identisch zwischen iOS App Store, Google Play und Supabase-Datenbank (`billing.ts`):
1. `fds_selbsthypnose_selbstbewusstsein` (1,99 €) – Mehr Selbstbewusstsein und Inneres Vertrauen
2. `fds_selbsthypnose_fokus_absolute_konzentration` (1,99 €) – Fokus und Absolute Konzentration
3. `fds_selbsthypnose_gesunde_ernaehrung` (1,99 €) – Gesunde Ernährung und Aktiver Lebensstil
4. `fds_meditation_innere_ruhe` (1,99 €) – Meditation Innere Ruhe
5. `fds_meditation_inneres_kind` (1,99 €) – Meditation Inneres Kind
6. `fds_herzkompass_meditation` (1,99 €) – Meditation Herzkompass
7. `fds_meditation_loslassen` (1,99 €) – Meditation Loslassen
8. `fds_schmetterling` (4,99 €) – Hörbuch: Der Tag, an dem der Schmetterling erwachte (Teil 1)
9. `fds_seele_wind` (4,99 €) – Hörbuch: Wo die Seele den Wind berührt (Teil 2)
10. `fds_mensch_sein` (4,99 €) – Hörbuch: Mut zum Echtsein
11. `fds_rauhnaechte` (9,99 €) – Meditationszyklus: Yggdrasils Atem | 12 Rauhnächte auf der Schwelle (13 Seelenreisen)

## 6. MAGIC LINK EXPRESS-KAUF & KAUFOPTIONEN
- Auf allen Produkt-, Audio-, Hörproben- und Hörbuch-Detailseiten (`AudioSessionPage`, `AudiobookPage`, `SoundSamplesLanding`) ist der Magic Link Express-Kauf einheitlich integriert:
  1. **Hero/Badge-Bereich**: Neben dem Preis-Badge (`Einmalig 1,99 € • Kein Abo`) befindet sich der Button `[🔑 Express-Kauf mit Magic Link (1,99 €)]`, der direkt zum Ruhe-Shop (`/ruhe-shop#product-...`) führt.
  2. **Für Gäste (`!user`)**: Transparente Zwei-Wege-Wahl im Freischaltbereich:
     - **Option 1: Express-Kauf mit Magic Link**: Ohne Passwort, ohne Registrierung, sofortige Freischaltung im Web-Player + Magic Link per E-Mail für alle weiteren Endgeräte.
     - **Option 2: Kostenloses Hörer-Konto (0 €)**: 1-Klick-Registrierung über Google, Apple, Meta (Facebook) oder E-Mail.
  3. **Für eingeloggte Nutzer (`user`)**: Kompakter Hinweis über den Express-Kauf mit Magic Link (sofortige Freischaltung im bestehenden Mediathek-Konto + E-Mail-Zugangslink für weitere Endgeräte).
- **Preise & Währung**: Beträge und Euro-Zeichen müssen immer zusammenhängend formatiert sein (`&nbsp;€` und `whitespace-nowrap`), damit das Euro-Zeichen niemals umbricht.

## 7. WORKFLOW-REGELN ZUR DATENSICHERHEIT & BUILDS
1. **Bei Arbeitsbeginn**: Stets prüfen, ob der lokale Branch `main` mit `git pull origin main` aktuell ist.
2. **Web-Build**: Für die Hostinger-Webseite ist `npm run build` (`dist/`) in Ordnung, damit die Webseite live sofort funktioniert.
3. **App-Builds (iOS & Android) – REIN MANUELL**:
   - In Xcode Cloud (App Store Connect) ist die automatische Startbedingung („Zweigänderungen“) deaktiviert.
   - iOS-Builds (Xcode Cloud / TestFlight) werden **ausschließlich manuell vom User im App Store Connect** („Build starten“) oder lokal in Xcode angestoßen.
   - Führe **NIEMALS automatisch Capacitor-Syncs (`npx cap sync`, `npx cap copy`) oder native App-Builds** für iOS oder Android aus!
4. **Vor Arbeitsende**: Änderungen committen und mit `git push origin main` zu GitHub übertragen.

## 8. SCHREIBSTIL- UND TYPOGRAFIE-RICHTLINIE (FLOW DER STILLE)
- **Kaufmanns-Und (&) durch „und“ ersetzen**:
  - Niemals das kaufmännische Und-Zeichen (`&` bzw. `&amp;`) in sichtbaren Texten, Überschriften, Badges oder Meta-Feldern verwenden.
  - Immer das deutsche Wort **„und“** ausschreiben (z. B. `Meditation und Achtsamkeit`, `Selbsthypnose und Tiefenentspannung`, `Wissen und Praxis`).
  - Dadurch werden wichtige **SEO-Keywords** natürlicher von Suchmaschinen gewertet und der Lesefluss bleibt ruhig und hochwertig.
- **Verbot von KI-Gedankenstrichen**:
  - Keine langen Striche mitten im Satz: Verwende weder Halbgeviertstriche (`–`) noch Geviertstriche (`—`) als Satzeinschübe.
  - Satzstruktur statt Einschub: Gedanken mit Punkt oder Komma trennen.
  - Bindestriche nur wo nötig: Ausschließlich reguläres Trennzeichen (`-`), sparsam und ohne Leerzeichen davor oder danach.
- **Strukturierung & visuelle Trennung**:
  - Kurze Angaben in Meta-Daten oder Kopfzeilen trennen mit schlichtem senkrechtem Strich (`|`) oder Punkt (`·`) statt Gedankenstrichen (z. B. `12 Minuten | Geführte Meditation` oder `Achtsamkeit · Kostenfrei`).
- **Satzbau & Lesbarkeit**:
  - Punkt vor Schachtelsatz. Echte Kommasetzung. Fließender, ruhiger Atemrhythmus beim Lesen.
- **Tonalität & Wortwahl**:
  - Einladung statt Druck: Formulierungen wie „Wenn du magst“, „Du kannst“ oder „Einladung zu“ bevorzugen. Keine Aufforderungen im Befehlston.
  - Keine leeren Phrasen: Begriffe wie „Tauche ein“, „Hektischer Alltag“, „Transformativ“ oder „Reise zu dir selbst“ konsequent vermeiden.
  - Klare deutsche Worte: Zusammengesetzte Wörter nach Möglichkeit zusammenschreiben.

## 9. KONTRAST- UND BARRIEREFREIHEITS-RICHTLINIE (WCAG-AA)
- **Hoher Kontrast als Kernprinzip**:
  - Alle Überschriften (H1, H2, H3), Fließtexte, Buttons und Badges müssen gestochen scharfen Kontrast bieten und WCAG-AA-konform sein.
  - Überschriften werden in sattem Schwarz / Anthrazit (`text-stone-950` bzw. `#0C0A09` / `#1C1917`) formatiert, niemals in verwaschenen Farben.
  - Fließtexte und Beschreibungen nutzen klares, sattes Dunkelstein (`text-stone-700` bis `text-stone-800`), niemals zu helle Grautöne auf weißem oder beigem Grund.
- **Strikte Vermeidung der Dark-Mode-Invertierungsfalle (`dark:`-Klassen)**:
  - Da das Farbkonzept von Flow der Stille auf warmen, hellen Farbtönen beruht (Hintergrund `#F5F5F0`, Kartenhintergrund `#FFFFFF`), dürfen keine unüberlegten Tailwind `dark:`-Textklassen wie `dark:text-white`, `dark:text-stone-100` oder `dark:text-emerald-300` verwendet werden, wenn der Hintergrund der Komponente hell bleibt.
  - Hintergrund: Betriebssysteme oder Browser im Dark Mode wenden `dark:` automatisch an. Fehlt der entsprechende dunkle Container-Hintergrund, führt dies zu weißer Schrift auf weißem Grund (Text wird komplett unsichtbar).
  - Regel: `dark:text-...` ist NUR erlaubt, wenn der umgebende Container explizit eine dunkle Hintergrundklasse wie `dark:bg-stone-900` besitzt.
- **Akzentfarben & Highlights prüfen**:
  - Auf hellen Karten (z. B. gelblich/beige Bernstein-Boxen wie der Express-Gastkauf) dürfen keine weißen oder hellgelben Texte liegen. Überschriften und Anleitungen dort immer in `text-stone-950 font-bold`.
  - Helle Salbeitöne (z. B. `#8A9A8A`) dürfen nur als dezente Schmuckelemente oder Hintergründe dienen, niemals für kleine Textzahlen oder Untertitel auf hellem Grund (dafür immer dunkle Grüntöne wie `#344034` / `text-emerald-900` oder `text-stone-800` nutzen).


## 10. AGENTEN-ZUGANG (STAND 12.12.2026, Details in `docs/AGENT_MCP.md`)
- **Statische Startseite für Agenten**: `index.html` enthält `HOME-ONLY`-Blöcke (H1, Links, Kontakt, Canonical). `scripts/agent-ready.mjs` (läuft in `npm run build`) baut daraus `dist/app.html` für alle Unterseiten und schreibt die Routenliste in `dist/.htaccess`.
- **Neue Top-Level-Route** in `src/index.tsx` wird beim Build automatisch freigeschaltet. Ohne Build liefert sie live **404**.
- **MCP-Server** `https://flow-der-stille.de/mcp` läuft als Cloudflare Worker (`workers/mcp/`), nicht bei Hostinger. Er wird **nicht** mit dem Git-Push aktualisiert: nach Änderungen an Produkten, Preisen oder Blogartikeln `npm run mcp:build` und `cd workers/mcp && npx wrangler deploy`.
- **Vorgerenderte Unterseiten (seit 17.12.2026)**: `npm run build:web` rendert alle Seiten aus `public/sitemap.xml` in einem lokalen Chrome und legt Titel, Meta-Tags und Inhalt nach `prerender-data/`. Bei jedem `npm run build` setzt `scripts/agent-ready.mjs` daraus `dist/prerender/*.html` zusammen und schreibt die Rewrite-Regeln in `dist/.htaccess`. Crawler ohne JavaScript bekommen so den vollen Text. **Nach sichtbaren Änderungen** (Texte, Preise, Produkte, Blogartikel, neue Seite in der Sitemap) `npm run build:web` ausführen und `prerender-data/` mit committen, sonst sehen Crawler den alten Stand.
- **Seiten werden einzeln geladen (seit 17.12.2026)**: Jede Seite in `src/index.tsx` ist mit `lazyPage(() => import('./pages/…'))` eingebunden (`src/lib/lazyPage.tsx`). Neue Seiten genauso einbinden, nicht per normalem `import`, sonst wächst das Hauptpaket wieder. `src/main.tsx` holt vor dem ersten Rendern den Teil der aufgerufenen Seite, damit vorgerenderte Seiten ohne Flackern übernommen werden.
- **Titel und Beschreibung**: `src/components/SEO.tsx` ersetzt „&“ durch „und“ und Gedankenstriche automatisch.
- **Blogartikel** liegen in `src/data/blogPosts.ts` und werden direkt in der App geladen. Eine `/api/blog`-Schnittstelle gibt es live nicht (Hostinger liefert nur statische Dateien).
- **Produktliste an drei Stellen** pflegen: `workers/mcp/offer.ts`, WebMCP-Script am Ende von `index.html`, `public/index.md`.
