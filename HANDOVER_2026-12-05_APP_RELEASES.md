# Handover 2026-12-05: app releases (Android 5.3.9 and iOS 1.0.3)

Open this file in Claude Code on the Windows PC (the one with the Android keystore) and say:
"Lies HANDOVER_2026-12-05_APP_RELEASES.md und führe Teil A aus."

Answer Dirk in German. Repo files stay in English.

## Status

- **Part A (Android 5.3.9 / 108): done on 2026-12-05.** 5.3.8 (107) had been live since 03.12. Built via Android Studio on the Windows PC (web build and `cap sync` beforehand; sanity checks passed: same `index-*.js` in app and dist, "sternenlicht" found in the bundle). The bundle was accepted by Play, so the upload key matches. It was added to the production release from the library, release notes (de-DE) as below, then submitted for review. Pre-checks had shown no problem, only the harmless "no deobfuscation file" warning. Status: "Änderungen, die überprüft werden". Managed publishing is off, so it goes live automatically after approval. Next free versionCode: 109.
- **Part B (iOS 1.0.3): done on 2026-12-05.** Build 45 (424fd95) submitted to App Review at 09:56, status "Warten auf Prüfung".

## What changed since the last store releases

The apps bundle the web build, so every web change since Android 5.3.8 / iOS 1.0.2 only reaches app users with a new build:

- New free children's audiobook "Der kleine Hüter der zwölf Sternenlichter" (`/hoerbuch/hoerbuch_sternenlichter`, product id `hoerbuch_sternenlichter`, preis 0, kategorie "Kinderhörbuch"). Plays without login via the audio worker. Author Jacqueline Schmetzer, narrator Lisa Ragusa.
  - Advent-style poster on the audiobook page and in the audiobook hub.
  - Labelled "Kinderhörbuch" in the player popup, the page badge, the hub, the shop and the "Neues Kinderhörbuch verfügbar!" popup.
- Advent calendar:
  - Days 6, 13 and 21 show a 2:30 excerpt of the kids audiobook and a link to it.
  - Days 7 and 14 are now called "2./3. Adventswoche".
- Shop: correct cover for the kids audiobook (it used to fall back to the Schmetterling cover).
- Small text fixes: no "&" in visible text, full author names.

Latest relevant commit on `main`: `cf6de72` (or newer).

## Part A: Android 5.3.9 (versionCode 108), Windows PC

`android/app/build.gradle` already has versionCode 108 and versionName "5.3.9". Do not bump again unless Play Console rejects 108 as already used.

1. **Check Play Console first** (https://play.google.com/console/u/1/, app "Flow der Stille", Veröffentlichungen – Übersicht):
   - Is 5.3.8 (107) approved or live, or still in review? Tell Dirk.
   - If 5.3.8 is still in review, uploading 5.3.9 replaces it in review. That is fine, because 5.3.9 contains everything from 5.3.8.
2. **Build:** in the repo folder run
   `powershell -ExecutionPolicy Bypass -File scripts\android-release.ps1`
   The script pulls `main`, installs dependencies, builds the web app, syncs Capacitor and builds the signed bundle.
   Expected output: `android\app\build\outputs\bundle\release\flow-der-stille-5.3.9-108.aab`.
   Never create a new keystore. `android/key.properties` must already exist on this PC.
3. **Sanity check before upload:**
   - The .aab exists and its file name says 5.3.9-108.
   - `android/app/src/main/assets/public/index.html` references the same `assets/index-*.js` as `dist/index.html`.
   - `grep -r "sternenlicht" android/app/src/main/assets/public/assets` finds matches (the kids audiobook is inside).
4. **Upload and submit** in the Play Console: Produktion (or the track used for 5.3.8) → Neuer Release → upload the .aab.
   Release notes (de-DE):
   ```
   Neu: Unser erstes Kinderhörbuch „Der kleine Hüter der zwölf Sternenlichter“, kostenlos für alle.
   Adventskalender: Hörprobe aus dem Kinderhörbuch an den Verlosungstagen.
   Kleinere Verbesserungen und Fehlerbehebungen.
   ```
   Then "Überprüfen und Einführung starten", and under Veröffentlichungen – Übersicht send the changes for review ("Zur Überprüfung senden"). Uploading alone is not submitting (see ANDROID_RELEASE_WORKFLOW.md).
5. Ask Dirk before the final submit click, then report the status.

Details and troubleshooting: `ANDROID_RELEASE_WORKFLOW.md`.

## Part B: iOS 1.0.3 (Mac, App Store Connect)

**Status 2026-12-05 09:56: done.** MARKETING_VERSION 1.0.3 pushed (424fd95), Xcode Cloud build 45 succeeded, version 1.0.3 submitted to App Review ("Warten auf Prüfung"). Nothing to do on the Windows PC for iOS.

Findings from the check on 2026-12-05:

- iOS 1.0.2 (build 44) is live. A new build needs MARKETING_VERSION 1.0.3 in `ios/App/App.xcodeproj/project.pbxproj` (currently 1.0.2). Xcode Cloud sets the build number itself.
- Xcode Cloud `ci_scripts/ci_post_clone.sh` runs `npm run build` and `npx cap sync ios` in the cloud, so a build from `main` contains all changes above. No local sync is needed.
- Project rule: Xcode Cloud builds are started only manually in App Store Connect, never automatically.
- In-app purchases: all 10 sold products are approved (incl. `fds_rauhnaechte`). `fds_meditation_loslassen` is a draft, but the product is inactive in the DB, so it is not offered.
- PayPal / magic-link checkout is hidden in the native apps. The Meta pixel only runs after cookie consent and is unchanged since 1.0 and 1.0.2.
- The Black Friday app promo (`promo_app_aktiv = true`, platform ios) ended on 29.11. It no longer shows, but can be switched off in app_config.
- Apple asks for updated age-rating answers (location sharing, dating). These are mandatory from 15.01.2027 and may be requested on submission. Both answers are "no".
- Apple review is slower from 18 to 26 December. Submit soon.

Steps once Dirk agrees:
1. Set MARKETING_VERSION to 1.0.3 (both build configurations), commit, push.
2. In App Store Connect: Xcode Cloud → start the build from `main` → wait for TestFlight processing.
3. Create version 1.0.3, attach the build, write "Neues in dieser Version" (same text as the Android notes), submit for review.
