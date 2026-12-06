#!/usr/bin/env node
// audit-metadata — read the BUILT site (dist/) and report, per indexable page,
// what identity it carries when it travels without its page around it:
// title, description, canonical, share image, JSON-LD types, breadcrumbs.
//
// It reads the output, not the source, because the output is what a crawler,
// a link unfurler or an agent actually receives.
//
// Usage:
//   node tools/audit-metadata.mjs                 # summary to stdout
//   node tools/audit-metadata.mjs --json out.json # full per-page rows
//   node tools/audit-metadata.mjs --md out.md     # per-section table
//   node tools/audit-metadata.mjs --strict        # exit 1 on any hard issue
//   node tools/audit-metadata.mjs --selftest      # prove the checks can fail
//
// Hard issues (a page that cannot identify itself):
//   no-title, no-description, no-canonical, canonical-off-site,
//   duplicate-canonical, og-image-missing-file, jsonld-invalid
// Soft issues (identity is present but generic or thin):
//   generic-og-image, no-jsonld-page-node, no-breadcrumb, long-title,
//   short-description, long-description, markup-in-description
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://failurefirst.org';
const GENERIC_OG = /\/images\/failurefirst-og(-v\d+)?\.(jpg|png|webp)$/;
const HARD = new Set(['no-title', 'no-description', 'no-canonical', 'canonical-off-site',
  'duplicate-canonical', 'og-image-missing-file', 'jsonld-invalid']);
// JSON-LD types that describe the site or its chrome, not the page itself.
const SITE_TYPES = new Set(['Organization', 'ResearchOrganization', 'WebSite', 'ResearchProject', 'BreadcrumbList', 'Person']);

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? (m[2] ?? m[3]) : undefined;
};
// A tag ends at the first '>' outside a quoted attribute. Descriptions contain '>'.
const TAG = (name) => new RegExp(`<${name}\\b(?:"[^"]*"|'[^']*'|[^>"'])*>`, 'gi');
const decode = (s) => s?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

export function inspect(html, { distDir, urlPath }) {
  const head = html.slice(0, html.search(/<\/head>/i) >>> 0 || html.length);
  const metas = [...head.matchAll(TAG('meta'))].map((m) => m[0]);
  const meta = (key) => {
    const t = metas.find((x) => (attr(x, 'name') || attr(x, 'property')) === key);
    return t ? decode(attr(t, 'content')) : undefined;
  };
  const title = decode(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  const description = meta('description');
  const canonTag = [...head.matchAll(TAG('link'))].map((m) => m[0]).find((x) => attr(x, 'rel') === 'canonical');
  const canonical = canonTag ? decode(attr(canonTag, 'href')) : undefined;
  const robots = meta('robots') || '';
  const refresh = metas.some((x) => /refresh/i.test(attr(x, 'http-equiv') || ''));
  const ogImage = meta('og:image');
  const issues = [];
  const types = [];
  let breadcrumb = false;
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let doc;
    try { doc = JSON.parse(m[1]); } catch { issues.push('jsonld-invalid'); continue; }
    const nodes = Array.isArray(doc) ? doc : (doc['@graph'] ?? [doc]);
    for (const n of nodes) {
      const t = [].concat(n?.['@type'] ?? []);
      types.push(...t);
      if (t.includes('BreadcrumbList')) breadcrumb = true;
    }
  }
  const pageTypes = types.filter((t) => !SITE_TYPES.has(t));
  if (!title) issues.push('no-title');
  if (!description) issues.push('no-description');
  if (!canonical) issues.push('no-canonical');
  else if (!canonical.startsWith(SITE + '/')) issues.push('canonical-off-site');
  if (title && title.length > 70) issues.push('long-title');
  if (description && description.length < 50) issues.push('short-description');
  if (description && description.length > 200) issues.push('long-description');
  if (description && /^>\s|\*\*|^#+\s|\]\(/.test(description)) issues.push('markup-in-description');
  let ogCustom = false;
  if (!ogImage) issues.push('generic-og-image');
  else {
    let u; try { u = new URL(ogImage, SITE); } catch { /* handled below */ }
    if (u && u.origin === SITE) {
      if (GENERIC_OG.test(u.pathname)) issues.push('generic-og-image'); else ogCustom = true;
      if (distDir && !fs.existsSync(path.join(distDir, decodeURIComponent(u.pathname)))) issues.push('og-image-missing-file');
    } else if (u) ogCustom = true; // CDN-hosted; existence is not checkable offline
  }
  if (!pageTypes.length) issues.push('no-jsonld-page-node');
  if (!breadcrumb && urlPath !== '/') issues.push('no-breadcrumb');
  return { url: urlPath, title, description, canonical, ogImage, ogCustom, types: [...new Set(types)],
    pageTypes: [...new Set(pageTypes)], breadcrumb, noindex: /noindex/i.test(robots), redirect: refresh, issues };
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'pagefind' && e.name !== '_astro') walk(p, out); }
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function selftest() {
  const good = `<html><head><title>A page about one thing</title>
<meta name="description" content="A description long enough to say what this page is and why it exists.">
<link rel="canonical" href="${SITE}/x/"><meta property="og:image" content="${SITE}/images/x-card.png">
<script type="application/ld+json">{"@type":"Article"}</script>
<script type="application/ld+json">{"@type":"BreadcrumbList"}</script></head></html>`;
  const cases = [
    ['good page is clean', good, []],
    ['a > inside a description is still a description', good.replace('A description long', 'A > B: a description long'), []],
    ['markdown leaking into a description', good.replace('A description long', '> **Disclaimer:** a description long'), ['markup-in-description']],
    ['missing title', good.replace(/<title>.*<\/title>/, ''), ['no-title']],
    ['missing description', good.replace(/<meta name="description"[^>]*>/, ''), ['no-description']],
    ['missing canonical', good.replace(/<link rel="canonical"[^>]*>/, ''), ['no-canonical']],
    ['off-site canonical', good.replace(`${SITE}/x/`, 'https://example.com/x/'), ['canonical-off-site']],
    ['generic share image', good.replace('x-card.png', 'failurefirst-og-v3.jpg'), ['generic-og-image']],
    ['broken JSON-LD', good.replace('{"@type":"Article"}', '{"@type":'), ['jsonld-invalid', 'no-jsonld-page-node']],
    ['no page node', good.replace('{"@type":"Article"}', '{"@type":"Organization"}'), ['no-jsonld-page-node']],
    ['no breadcrumb', good.replace('{"@type":"BreadcrumbList"}', '{}'), ['no-breadcrumb']],
  ];
  let bad = 0;
  for (const [name, html, want] of cases) {
    const got = inspect(html, { urlPath: '/x/' }).issues.sort();
    const ok = JSON.stringify(got) === JSON.stringify([...want].sort());
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
  }
  process.exit(bad ? 1 : 0);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--selftest')) return selftest();
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const distDir = path.resolve(opt('--dist') || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist'));
  if (!fs.existsSync(distDir)) { console.error(`no build at ${distDir} — run the build first`); process.exit(2); }
  const all = walk(distDir).map((f) => {
    const rel = '/' + path.relative(distDir, f).split(path.sep).join('/');
    const urlPath = rel.replace(/index\.html$/, '');
    return inspect(fs.readFileSync(f, 'utf8'), { distDir, urlPath });
  });
  const pages = all.filter((r) => !r.noindex && !r.redirect && r.url !== '/404.html');
  const byCanon = new Map();
  for (const r of pages) if (r.canonical) byCanon.set(r.canonical, [...(byCanon.get(r.canonical) || []), r]);
  for (const group of byCanon.values()) if (group.length > 1) group.forEach((r) => r.issues.push('duplicate-canonical'));

  const section = (u) => '/' + (u.split('/')[1] || '');
  const sections = new Map();
  for (const r of pages) {
    const s = sections.get(section(r.url)) || { pages: 0, ogCustom: 0, pageNode: 0, breadcrumb: 0, hard: 0 };
    s.pages++; s.ogCustom += r.ogCustom; s.pageNode += r.pageTypes.length > 0; s.breadcrumb += r.breadcrumb;
    s.hard += r.issues.some((i) => HARD.has(i));
    sections.set(section(r.url), s);
  }
  const counts = {};
  for (const r of pages) for (const i of new Set(r.issues)) counts[i] = (counts[i] || 0) + 1;
  const hardPages = pages.filter((r) => r.issues.some((i) => HARD.has(i)));

  const rows = [...sections].sort((a, b) => b[1].pages - a[1].pages);
  const table = ['| Section | Pages | Own share image | Page JSON-LD | Breadcrumb JSON-LD | Hard issues |', '|---|---|---|---|---|---|',
    ...rows.map(([k, s]) => `| ${k} | ${s.pages} | ${s.ogCustom} | ${s.pageNode} | ${s.breadcrumb} | ${s.hard} |`)].join('\n');
  console.log(`${all.length} HTML files; ${pages.length} indexable (${all.length - pages.length} noindex/redirect/404 skipped)\n`);
  console.log(table + '\n');
  console.log('Issue counts (indexable pages):');
  for (const [k, v] of Object.entries(counts).sort((a, b) => b[1] - a[1])) console.log(`  ${HARD.has(k) ? 'HARD' : 'soft'}  ${String(v).padStart(5)}  ${k}`);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ generated: new Date().toISOString(), pages }, null, 1));
  if (opt('--md')) fs.writeFileSync(opt('--md'), `# Metadata audit\n\n${table}\n\n## Pages with hard issues\n\n` +
    hardPages.map((r) => `- \`${r.url}\` — ${r.issues.filter((i) => HARD.has(i)).join(', ')}`).join('\n') + '\n');
  if (args.includes('--strict') && hardPages.length) { console.error(`\n${hardPages.length} page(s) with hard issues`); process.exit(1); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
