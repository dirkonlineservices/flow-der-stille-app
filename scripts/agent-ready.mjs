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

console.log(`agent-ready: dist/app.html written, ${segments.size} SPA routes in dist/.htaccess`);
