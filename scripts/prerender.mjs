// =============================================================================
// FLOW DER STILLE – Vorrendern (Prerendering) für Google und KI-Crawler
// -----------------------------------------------------------------------------
// Rendert jede Adresse aus dist/sitemap.xml (außer der Startseite, die hat ihren
// eigenen statischen Inhalt in index.html) in einem lokalen Chrome und speichert
// pro Seite einen Baustein nach prerender-data/<pfad>.json:
//   { title, head: [Helmet-Tags], root: Inhalt von <div id="root"> }
//
// Die fertigen HTML-Seiten entstehen erst beim Build: scripts/agent-ready.mjs setzt
// jeden Baustein in die aktuelle App-Hülle (dist/app.html) ein und schreibt die
// Rewrite-Regeln in dist/.htaccess. Dadurch passen Skript- und CSS-Dateinamen immer
// zum aktuellen Build, auch wenn Hostinger nach dem Push selbst neu baut.
//
// Wann neu ausführen? Immer wenn sich sichtbare Inhalte ändern (Texte, Preise,
// neue Produkte, neue Blogartikel, neue Seiten in der Sitemap). Ergebnis committen.
//
// Aufruf:   npm run build:web     (= npm run build + dieses Skript + npm run build)
// Chrome:   wird automatisch gesucht, sonst CHROME_PATH=/pfad/zu/chrome setzen
// =============================================================================
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const OUT = path.resolve(__dirname, '..', 'prerender-data');
const DIST_OUT = path.join(DIST, 'prerender');

const SITE = 'https://flow-der-stille.de';

// Externe Dienste beim Vorrendern blockieren (keine Tracking-Hits, keine fremden Skripte im HTML)
const BLOCKED = /googletagmanager|google-analytics|doubleclick|facebook|fbcdn|paypal|stripe/i;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.xml': 'application/xml',
  '.mp3': 'audio/mpeg',
};

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Kein Chrome gefunden. Bitte CHROME_PATH setzen.');
  return found;
}

// Mini-Server: liefert dist/ aus, unbekannte Pfade bekommen die App-Hülle (dist/index.html)
function startServer() {
  const shell = fs.readFileSync(path.join(DIST, 'app.html'));
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(DIST, urlPath);
    if (file.startsWith(DIST) && !file.startsWith(DIST_OUT) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      return fs.createReadStream(file).pipe(res);
    }
    if (urlPath.startsWith('/api/')) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(shell);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function readSitemapPaths() {
  const xml = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].trim().replace(/&amp;/g, '&'))
    .filter((loc) => loc.startsWith(SITE))
    .map((loc) => loc.slice(SITE.length) || '/')
    .filter((p) => p !== '/');
}

async function renderPage(browser, origin, urlPath) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 1280, height: 900 });
    await page.setRequestInterception(true);
    page.on('request', (r) => (BLOCKED.test(r.url()) ? r.abort() : r.continue()));

    await page.goto(origin + urlPath, { waitUntil: 'networkidle0', timeout: 45000 });
    await page.waitForFunction(
      () => document.querySelector('link[rel="canonical"]') && document.querySelector('#root')?.children.length,
      { timeout: 15000 },
    );
    await new Promise((r) => setTimeout(r, 1500)); // Animationen und späte Helmet-Updates abwarten

    const result = await page.evaluate(async () => {
      // Nur von React (Helmet) erzeugte Head-Tags übernehmen, nicht die der Hülle
      const shellHtml = await (await fetch('/app.html')).text();
      const shellHead = new DOMParser().parseFromString(shellHtml, 'text/html').head;
      const shellTags = new Set([...shellHead.children].map((n) => n.outerHTML));
      const head = [...document.head.querySelectorAll('meta, link[rel="canonical"], script[type="application/ld+json"]')]
        .filter((n) => !shellTags.has(n.outerHTML))
        .map((n) => { n.removeAttribute('data-rh'); return n.outerHTML; });

      const root = document.querySelector('#root');
      // Cookie-Abfrage, Pop-ups und andere bildschirmfüllende Überlagerungen gehören nicht in den Seiteninhalt
      root.querySelectorAll('.fixed.inset-0, [role="dialog"]').forEach((n) => n.remove());
      // Strukturierte Daten (JSON-LD) der Seite stehen bei React 19 im Inhalt und bleiben erhalten
      root.querySelectorAll('script:not([type="application/ld+json"]), noscript, iframe').forEach((n) => n.remove());

      const text = root.innerText;
      const notFound = /existiert leider nicht/.test(text);
      const robots = document.querySelector('meta[name="robots"]')?.content || '';
      return {
        title: document.title,
        head,
        root: root.innerHTML,
        words: text.split(/\s+/).filter(Boolean).length,
        h1: root.querySelectorAll('h1').length,
        notFound,
        robots,
      };
    });

    const permanent = (msg) => Object.assign(new Error(msg), { permanent: true });
    if (result.notFound) throw permanent('App zeigt die 404-Seite');
    if (/noindex/.test(result.robots)) throw permanent('Seite ist noindex – gehört nicht in die Sitemap');
    if (result.words < 40) throw new Error(`nur ${result.words} Wörter, Seite war vermutlich noch nicht fertig geladen`);
    const clean = (v) => v.split(origin).join(SITE);
    return { title: result.title, head: result.head.map(clean), root: clean(result.root), words: result.words, h1: result.h1 };
  } finally {
    await page.close().catch(() => {}); // Tab ist nach einem Absturz evtl. schon weg
  }
}

async function main() {
  if (!fs.existsSync(path.join(DIST, 'app.html'))) throw new Error('dist/app.html fehlt. Zuerst "npm run build" ausführen.');

  // Erst in einen Temp-Ordner rendern, am Ende austauschen → nie halbe Ergebnisse in public/
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fds-prerender-'));
  const paths = readSitemapPaths();
  const server = await startServer();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const launch = () => puppeteer.launch({
    executablePath: findChrome(),
    headless: true,
    protocolTimeout: 60000,
    args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
  let browser = await launch();

  let ok = 0;
  const failed = [];
  const rendered = [];
  for (const urlPath of paths) {
    // Chrome stürzt gelegentlich ab („Connection closed“) → neu starten und bis zu 3× versuchen
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        if (!browser.connected) browser = await launch();
        // Watchdog: hängt Chrome, wird es nach 90 s beendet und neu gestartet
        let timer;
        const watchdog = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Zeitüberschreitung (90 s)')), 90000);
        });
        let snap;
        try {
          snap = await Promise.race([renderPage(browser, origin, urlPath), watchdog]);
        } catch (err) {
          if (!err.permanent) {
            browser.process()?.kill('SIGKILL');
            browser = await launch();
          }
          throw err;
        } finally {
          clearTimeout(timer);
        }
        const target = path.join(TMP, `${urlPath}.json`);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, JSON.stringify({ path: urlPath, title: snap.title, head: snap.head, root: snap.root }));
        ok++;
        rendered.push(urlPath);
        console.log(`  ✓ ${urlPath} (${snap.words} Wörter, ${snap.h1} h1)`);
        break;
      } catch (err) {
        const retry = attempt < 3 && !err.permanent;
        console.warn(`  ${retry ? '↻' : '✗'} ${urlPath} – ${err.message}`);
        if (!retry) { failed.push(urlPath); break; }
      }
    }
  }

  await browser.close().catch(() => browser.process()?.kill('SIGKILL'));
  server.close();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.cpSync(TMP, OUT, { recursive: true });
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\nVorgerendert: ${ok}/${paths.length} Seiten nach prerender-data/. Jetzt "npm run build" ausführen und beides committen.`);
  if (failed.length) {
    console.warn(`Nicht vorgerendert (werden wie bisher als normale App ausgeliefert): ${failed.join(', ')}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
