# Android Release Workflow – Flow der Stille (Antigravity Guide)

Dieses Dokument beschreibt den exakten Ablauf, um für **Flow der Stille** ein neues Android-Release (App Bundle `.aab` für den Google Play Store) zu erstellen – sowohl manuell über Android Studio als auch automatisiert über Antigravity CLI.

---

## 🚀 Schnellweg: ein Skript macht alles (empfohlen)

Auf dem Rechner mit dem Keystore, im Projektordner:

**Windows (PowerShell):**
```powershell
powershell -ExecutionPolicy Bypass -File scripts\android-release.ps1
```

**macOS / Linux:**
```bash
sh scripts/android-release.sh
```

Das Skript holt den aktuellen Stand von `main`, installiert die Abhängigkeiten, baut die Web-App, synchronisiert sie ins Android-Projekt und baut das **signierte** App Bundle. Ergebnis:
`android/app/build/outputs/bundle/release/flow-der-stille-<versionName>-<versionCode>.aab`

Einmalig nötig: Node.js 22+, Git, Android Studio und die Datei `android/key.properties` (Vorlage im Skript, wird nie ins Git übernommen). Die Versionsnummer (`versionCode`) wird vorher im Repo erhöht, nicht im Skript.

## ⚠️ Die wichtigste Regel: Der Keystore (Upload-Key)

> [!WARNING]
> **NIEMALS einen neuen Keystore erzeugen!**  
> Google Play akzeptiert Updates für eine bestehende App **ausschließlich mit demselben Signaturschlüssel**, mit dem Version 1.0 signiert wurde. Wird ein neuer Key erstellt, schlägt der Upload in der Play Console fehl.

- **Speicherort:** Der Release-Keystore liegt auf dem **Windows-PC** unter `C:\Users\dirks\Documents\Flow der Stille App\DEV Flow_der_Stille\AppKeys\flow-der-stille.jks`. Er liegt nicht auf GitHub und soll dort auch nie liegen.
- **Passwörter und Alias** stehen nicht in der `.jks`-Datei. Auf dem Windows-PC hat Android Studio sie gespeichert (im Dialog „Generate Signed App Bundle“ vorausgefüllt).
- **Offen (Stand 05.12.2026):** Sicherungskopie der `.jks` anlegen (z. B. USB-Stick) und Passwörter + Alias in einem Passwort-Manager ablegen. Bisher existiert der Schlüssel nur auf dem Windows-PC.
- **Übertragung auf den Mac (nur falls dort gebaut werden soll):**
  1. Kopiere deine `.jks`-Datei vom Windows-PC auf den Mac (z. B. nach `~/android-keystore/flow-der-stille.jks`).
  2. **Wichtig:** Diese Datei darf **niemals in Git committed werden** (liegt außerhalb des Repos oder ist durch `.gitignore` geschützt).

---

## 🚀 Der Release-Ablauf in 4 Schritten

### Schritt 1: Web-Code kompilieren & in Android einbinden
In Antigravity (Terminal im Projekt `flow-der-stille-app`):
```bash
npm run build
npx cap sync android
```
*Was passiert:* Vite baut die neuesten Web-Assets (inkl. aller Komponenten, Bilder und Fixes wie dem Weltenbaum-Cover und der 2 Std. 59 Min. Laufzeit) und kopiert sie direkt in `android/app/src/main/assets/public/`.

---

### Schritt 2: Versionsnummer für Google Play erhöhen
Vor jedem Upload in die Google Play Console **muss** der `versionCode` in der Datei `android/app/build.gradle` um 1 erhöht werden:

```groovy
// android/app/build.gradle (Zeile ~13)
defaultConfig {
    applicationId "app.flowderstille.de"
    minSdkVersion rootProject.ext.minSdkVersion
    targetSdkVersion rootProject.ext.targetSdkVersion
    
    versionCode 108        // <-- HIER: Jedes Release +1 (nächstes Release: 109)
    versionName "5.3.9"    // <-- Sichtbare Version
```

Die Erhöhung immer im Repo committen. Welche Nummern schon vergeben sind, zeigt die Play Console unter **App-Bundle-Explorer → Alle App-Bundles**.

*Antigravity-Befehl zum Prüfen / Setzen:*
Du kannst Antigravity einfach sagen: *„Erhöhe den versionCode in build.gradle für das nächste Release.“*

---

### Schritt 3: Signed App Bundle (.aab) erzeugen

Es gibt zwei Wege:

#### Weg A: Über Android Studio auf dem Windows-PC (so gemacht bei 5.3.9)
Vorher Schritt 1 ausführen (`npm install --legacy-peer-deps --ignore-scripts`, `npm run build`, `npx cap sync android`).
1. Android Studio öffnen (installiert unter `C:\Program Files\Android\Android Studio1`).
2. **File → Open** → Ordner `C:\Users\dirks\Documents\flow-der-stille-app\android`, Gradle-Sync abwarten.
3. Menü über das **☰-Symbol oben links** → **Build → Generate Signed App Bundle or APK…**
4. **Android App Bundle** auswählen → *Next*.
5. Keystore (`…\AppKeys\flow-der-stille.jks`) und Passwörter sind vorausgefüllt. Falls nicht: **Choose existing…** → *Next*.
6. Destination Folder: **Desktop**, Build-Variante **release** → *Create*.
7. Ergebnis: `C:\Users\dirks\OneDrive\Desktop\release\app-release.aab`.

Hinweise:
- Angebote, Gradle oder das Android-Plugin zu aktualisieren, während eines Releases **ablehnen**.
- Die Datei `build.gradle (:capacitor-app)` zeigt `versionCode 1`. Das ist ein Plugin, nicht die App. Die App-Version steht in `android/app/build.gradle`.

#### Weg B: Per Skript / Gradle (ohne GUI)
Benötigt die Datei `android/key.properties` (ist per `.gitignore` ausgeschlossen):
```properties
storeFile=C:/Users/dirks/Documents/Flow der Stille App/DEV Flow_der_Stille/AppKeys/flow-der-stille.jks
storePassword=DEIN_KEYSTORE_PASSWORT
keyAlias=DEIN_KEY_ALIAS
keyPassword=DEIN_KEY_PASSWORT
```
**Achtung:** Fehlt `key.properties`, baut Gradle (`gradlew bundleRelease`) ohne Fehlermeldung ein **unsigniertes** Bundle, das Google ablehnt. Das Skript `scripts\android-release.ps1` prüft deshalb, ob die Datei existiert und keine Platzhalter enthält. Es bricht ab, sobald ein Schritt fehlschlägt, und löscht vorher das alte Bundle, damit nie ein früherer Build unter neuem Namen ausgegeben wird. Ergebnis des Skripts: `android\app\build\outputs\bundle\release\flow-der-stille-<versionName>-<versionCode>.aab`.
---

### Schritt 4: In der Google Play Console hochladen **und einreichen**
1. [Google Play Console](https://play.google.com/console/u/1/) öffnen (Entwicklerkonto Flow der Stille), App **Flow der Stille** auswählen.
2. **Produktion → Neuen Release erstellen** (oder einen vorhandenen Entwurf über **Release bearbeiten** öffnen).
3. Die `.aab` hochladen. Ist sie schon hochgeladen, aber nicht im Release: **Aus der Bibliothek hinzufügen** → Version auswählen. Danach muss dort z. B. **108 (5.3.9)** stehen.
4. Versionshinweise innerhalb der Sprach-Tags eintragen:
   ```
   <de-DE>
   Text der Versionshinweise
   </de-DE>
   ```
5. **Weiter** → Prüfseite. Die Warnung „keine Offenlegungsdatei verknüpft“ ist harmlos (R8/ProGuard ist aus). Fehler müssen behoben werden.
6. **Speichern** → **Zur Übersicht** (Veröffentlichungen – Übersicht).
7. Prüfen, dass dort **kein „Problem ansehen“** steht. Dann **„Änderung(en) zur Überprüfung einreichen“** klicken.
8. Kontrolle: Die Übersicht zeigt **„Änderungen, die überprüft werden“**. Erst dann ist eingereicht. Da „Verwaltete Veröffentlichung“ aus ist, geht das Update nach der Freigabe automatisch live.

---

## ⚠️ Lesson learned (03.12.2026): Hochladen ist nicht Einreichen

Version 5.3.8 (107) wurde am 22.11.2026 hochgeladen, lag dann aber bis 03.12. als **Entwurf** herum. Android-Nutzer hatten so lange noch 5.3.7 vom 15.11. Es fehlten zwei Dinge:

1. **Zur Überprüfung einreichen.** Nach dem Speichern **Veröffentlichungen – Übersicht** öffnen, **„Änderungen zur Überprüfung einreichen“** klicken und bestätigen. Danach muss dort „Änderungen, die überprüft werden“ stehen.
2. **Vorabprüfungen bestehen.** Steht dort „1 Problem ansehen“, zuerst diesen Punkt beheben. Damals fehlte die **Erklärung zum Händlerstatus auf App-Ebene** (EU-DSA). Einstellung: „Ja, mein Händlerstatus gilt für diese App“, AGB-URL `https://www.flow-der-stille.de/agb`. Sie ist jetzt für die App gespeichert.

Außerdem die versionCode-Erhöhung jedes Mal im Repo committen. 107 war hochgeladen, im Repo stand aber noch 106.

Die Play Console läuft im Chrome-Profil des Flow-der-Stille-Entwicklerkontos (`/console/u/1/`). Das private Googlemail-Konto hat kein Entwicklerkonto.

## Verlauf

- **05.12.2026 – 5.3.9 (108):** Kinderhörbuch „Der kleine Hüter der zwölf Sternenlichter“ und Hörprobe an den Adventskalender-Tagen 6, 13 und 21. Gebaut über Android Studio (Weg A) auf dem Windows-PC, am 05.12. vormittags zur Überprüfung eingereicht. Die Vorabprüfungen hatten kein Problem gemeldet. Das Bundle war zunächst hochgeladen, hing aber nicht am Release (Entwurf ohne Bundle) und wurde über „Aus der Bibliothek hinzufügen“ ergänzt. Nächste freie Nummer: **109**.
- **03.12.2026 – 5.3.8 (107):** nach fast zwei Wochen als Entwurf eingereicht und veröffentlicht (siehe Lesson learned).

---

## 📋 Antigravity-Prompt zum Wiederverwenden

Wenn du beim nächsten Mal Antigravity bitten möchtest, das Release vorzubereiten, kannst du folgenden Prompt verwenden:

```text
Bereite bitte das nächste Android-Release für Flow der Stille vor:
1. Erhöhe den versionCode in android/app/build.gradle um 1.
2. Führe npm run build und npx cap sync android aus.
3. Zeige mir den Pfad an, wo ich das fertige Projekt in Android Studio öffnen oder bauen kann.
```
