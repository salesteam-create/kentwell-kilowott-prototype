#!/usr/bin/env node
/*
 * Stitches src/pages/*.html into src/layout.html with the shared partials and
 * writes the finished pages to the repo root, where GitHub Pages serves them.
 *
 * No dependencies, no install step. Run `node build.js` after editing anything
 * under src/, then commit both the source and the generated page.
 *
 * Each page starts with a JSON config block in an HTML comment:
 *
 *   <!--config
 *   { "out": "whats-on.html", "title": "...", "description": "...",
 *     "nav": "whats-on", "bodyClass": "page-list", "entry": false }
 *   -->
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const PAGES = path.join(SRC, 'pages');

const read = p => fs.readFileSync(p, 'utf8');

const layout = read(path.join(SRC, 'layout.html'));
const partials = {
  header: read(path.join(SRC, 'partials/header.html')),
  footer: read(path.join(SRC, 'partials/footer.html')),
  scripts: read(path.join(SRC, 'partials/scripts.html')),
  entry: read(path.join(SRC, 'partials/entry.html'))
};

const CONFIG = /^\s*<!--config\s*([\s\S]*?)-->\s*/;

// Marks the nav item for the current page, for both the desktop bar and the drawer.
function markNav(html, key) {
  if (!key) return html.replace(/ data-nav="[^"]*"/g, '');
  return html.replace(/ data-nav="([^"]*)"/g, (_, k) =>
    k === key ? ' aria-current="page" class="is-current"' : '');
}

const files = fs.readdirSync(PAGES)
  .filter(f => f.endsWith('.html') && !f.startsWith('_'))
  .sort();

if (!files.length) {
  console.error('No pages found in src/pages. Nothing to build.');
  process.exit(1);
}

let built = 0;
for (const file of files) {
  const raw = read(path.join(PAGES, file));
  const m = raw.match(CONFIG);
  if (!m) {
    console.error('✗ ' + file + ': missing <!--config ... --> block');
    process.exitCode = 1;
    continue;
  }

  let cfg;
  try {
    cfg = JSON.parse(m[1]);
  } catch (e) {
    console.error('✗ ' + file + ': config is not valid JSON (' + e.message + ')');
    process.exitCode = 1;
    continue;
  }

  for (const key of ['out', 'title', 'description']) {
    if (!cfg[key]) {
      console.error('✗ ' + file + ': config is missing "' + key + '"');
      process.exitCode = 1;
      cfg = null;
      break;
    }
  }
  if (!cfg) continue;

  const body = raw.slice(m[0].length);

  const html = layout
    .replace(/\{\{title\}\}/g, cfg.title)
    .replace(/\{\{description\}\}/g, cfg.description)
    .replace(/\{\{ogImage\}\}/g, cfg.ogImage || 'hero-hall.webp')
    .replace(/\{\{bodyClass\}\}/g, cfg.bodyClass ? ' class="' + cfg.bodyClass + '"' : '')
    .replace(/\{\{entry\}\}/g, cfg.entry ? partials.entry : '')
    .replace(/\{\{header\}\}/g, markNav(partials.header, cfg.nav))
    .replace(/\{\{footer\}\}/g, partials.footer)
    .replace(/\{\{scripts\}\}/g, partials.scripts)
    .replace(/\{\{body\}\}/g, () => body.replace(/\s+$/, ''));

  const left = html.match(/\{\{[a-zA-Z]+\}\}/g);
  if (left) {
    console.error('✗ ' + file + ': unresolved placeholders ' + [...new Set(left)].join(', '));
    process.exitCode = 1;
    continue;
  }

  fs.writeFileSync(path.join(ROOT, cfg.out), html);
  console.log('✓ ' + cfg.out.padEnd(18) + ' from src/pages/' + file);
  built++;
}

console.log('\n' + built + ' page' + (built === 1 ? '' : 's') + ' built.');
