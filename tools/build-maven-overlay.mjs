import { cp, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';

// Run from the original Astro checkout after its normal build.
const root = process.cwd();
const original = resolve(root, 'dist');
const update = resolve(root, 'maven-update');
const stage = await mkdtemp(join(tmpdir(), 'maven-astro-'));
const rendered = join(stage, 'dist');

const routes = {
  tr: { machines: 'makineler', company: 'kurumsal', quote: 'teklif-al', contact: 'iletisim',
    applications: 'uygulamalar', supplies: 'murekkep-sarf', service: 'teknik-servis',
    thankYou: 'tesekkurler', legal: ['kvkk-aydinlatma-metni', 'cerez-politikasi', 'kullanim-kosullari'] },
  en: { machines: 'machines', company: 'company', quote: 'request-a-quote', contact: 'contact',
    applications: 'applications', supplies: 'inks-supplies', service: 'service',
    thankYou: 'thank-you', legal: ['privacy-notice', 'cookie-policy', 'terms-of-use'] },
};

async function htmlFiles(directory, path = '') {
  const paths = [];
  for (const entry of await readdir(join(directory, path), { withFileTypes: true })) {
    if (entry.isDirectory()) paths.push(...await htmlFiles(directory, join(path, entry.name)));
    else if (entry.name.endsWith('.html')) paths.push(join(path, entry.name));
  }
  return paths;
}

const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function fallback(file, available) {
  const parts = dirname(file).split(sep);
  const locale = parts[0] === 'en' ? parts.shift() : 'tr';
  const [section, category] = parts;
  const { machines, applications, supplies, quote, service, contact, thankYou, legal, company } = routes[locale];
  const prefix = locale === 'en' ? '/en/' : '/';
  const target = (slug) => prefix + (slug ? slug + '/' : '');
  const has = (slug) => available.has(join(locale === 'en' ? 'en' : '', slug, 'index.html'));
  if (section === machines) {
    if (category && has(machines + '/' + category)) {
      return { locale, href: target(machines + '/' + category) };
    }
    return { locale, href: target(machines) };
  }
  const parent = { [applications]: applications, [supplies]: supplies, [service]: service };
  if (parent[section]) {
    const slug = parent[section];
    return { locale, href: target(has(slug) ? slug : section === service ? contact : machines) };
  }
  if (section === thankYou) return { locale, href: target(quote) };
  if (legal.includes(section)) return { locale, href: target(has(section) ? section : company) };
  return { locale, href: target('') };
}

try {
  const previous = await htmlFiles(original);
  const run = spawnSync(process.execPath, [join(update, 'build-maven.mjs')], {
    cwd: update, stdio: 'inherit',
    env: { ...process.env, MAVEN_CATALOG: join(update, 'catalog'), MAVEN_OUTPUT: rendered },
  });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error('Maven catalogue build failed.');
  const available = new Set(await htmlFiles(rendered));
  for (const locale of ['', 'en']) {
    for (const slug of ['', routes[locale || 'tr'].machines, routes[locale || 'tr'].company]) {
      if (!available.has(join(locale, slug, 'index.html'))) throw new Error('Missing updated route: ' + join(locale, slug));
    }
  }
  await cp(rendered, original, { recursive: true });
  for (const file of previous) {
    if (available.has(file) || file === '404.html') continue;
    const { locale, href } = fallback(file, available);
    const safe = escape(href);
    const label = locale === 'tr' ? 'Güncel sayfaya git' : 'Go to the current page';
    await writeFile(join(original, file), `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Maven</title><meta http-equiv="refresh" content="0; url=${safe}"></head><body><a href="${safe}">${label}</a></body></html>`);
  }
  for (const name of await readdir(original)) {
    if (/^sitemap-(?:index|\d+)\.xml$/.test(name)) await rm(join(original, name));
  }
  if (previous.includes('404.html') && !available.has('404.html')) {
    await writeFile(join(original, '404.html'), '<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>404 | Maven</title></head><body><h1>Sayfa bulunamadı / Page not found</h1><a href="/">Türkçe</a> <a href="/en/">English</a></body></html>');
  }
  await readFile(join(original, 'sitemap.xml'));
  console.log(`Integrated ${available.size} Maven pages with ${previous.length} existing Astro route files.`);
} finally {
  await rm(stage, { recursive: true, force: true });
}
