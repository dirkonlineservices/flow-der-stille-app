// Runs after `vite build` (see package.json "build").
// 1. dist/app.html: copy of dist/index.html without the HOME-ONLY blocks
//    (static start page shell, canonical, description). Served for every SPA
//    route except "/" and as the 404 page.
// 2. dist/.htaccess: fills the SPA route list from src/index.tsx, so only
//    known routes answer 200 and everything else gets a real 404.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

// 1. app.html
const indexHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const homeBlock = /[ \t]*<!-- HOME-ONLY:START[\s\S]*?<!-- HOME-ONLY:END -->\n?/g;
const blocks = indexHtml.match(homeBlock) || [];
if (blocks.length < 3) throw new Error(`Expected at least 3 HOME-ONLY blocks in dist/index.html, found ${blocks.length}`);
const appHtml = indexHtml.replace(homeBlock, '');
if (!appHtml.includes('<div id="root"></div>')) throw new Error('dist/app.html: #root is not empty after stripping HOME-ONLY blocks');
fs.writeFileSync(path.join(DIST, 'app.html'), appHtml);

// 2. Route list
const routerSrc = fs.readFileSync(path.join(ROOT, 'src', 'index.tsx'), 'utf8');
const segments = new Set();
for (const [, p] of routerSrc.matchAll(/path="([^"]+)"/g)) {
  const first = p.replace(/^\//, '').split('/')[0];
  if (!first || first === '*' || first.startsWith(':')) continue;
  segments.add(first);
}
if (segments.size < 20) throw new Error(`Only ${segments.size} routes found in src/index.tsx, refusing to write .htaccess`);
const escaped = [...segments].sort().map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

const htPath = path.join(DIST, '.htaccess');
const ht = fs.readFileSync(htPath, 'utf8');
if (!ht.includes('__SPA_ROUTES__')) throw new Error('dist/.htaccess: __SPA_ROUTES__ placeholder missing');
fs.writeFileSync(htPath, ht.replace('__SPA_ROUTES__', escaped.join('|')));

// 3. Prerendered pages: put every snapshot from prerender-data/ (written by scripts/prerender.mjs)
//    into the current app shell, so crawlers get title, description, canonical and text without
//    JavaScript. main.tsx removes the [data-static-home] tags on start, React replaces #root.
const DATA = path.join(ROOT, 'prerender-data');
const OUT = path.join(DIST, 'prerender');
fs.rmSync(OUT, { recursive: true, force: true });
const snapshots = [];
const walk = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.json')) snapshots.push(JSON.parse(fs.readFileSync(full, 'utf8')));
  }
};
walk(DATA);

const escapeHtml = (v) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rules = [];
for (const snap of snapshots) {
  if (!/^\/[a-z0-9_\-/]+$/i.test(snap.path) || !segments.has(snap.path.split('/')[1])) {
    console.warn(`agent-ready: snapshot ${snap.path} skipped (no matching route)`);
    continue;
  }
  const headTags = snap.head
    .map((tag) => '    ' + tag.replace(/^<(meta|link|script)\b/, '<$1 data-static-home'))
    .join('\n');
  let html = appHtml.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(snap.title)}</title>\n${headTags}`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${snap.root}</div>`);
  if (html === appHtml || !html.includes(headTags)) throw new Error(`agent-ready: could not compose ${snap.path}`);
  const target = path.join(OUT, `${snap.path}.html`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
  const pattern = snap.path.slice(1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  rules.push(`  RewriteRule ^${pattern}/?$ /prerender${snap.path}.html [L]`);
}
const htNow = fs.readFileSync(htPath, 'utf8');
if (!htNow.includes('  # __PRERENDER_RULES__')) throw new Error('dist/.htaccess: __PRERENDER_RULES__ placeholder missing');
fs.writeFileSync(htPath, htNow.replace('  # __PRERENDER_RULES__', () => rules.sort().join('\n')));

console.log(`agent-ready: dist/app.html written, ${segments.size} SPA routes and ${rules.length} prerendered pages in dist/.htaccess`);
