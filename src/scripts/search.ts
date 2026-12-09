/**
 * Site search client, shared by the header dialog and the search page.
 *
 * Pagefind builds a static index after `astro build` (see package.json), one
 * per <html lang>. Pages tag themselves with a `kind` filter (machine,
 * application, ink, page) and machine pages add `image` and `family` metadata
 * (src/layouts/Base.astro, MachinePage.astro), so a result can show what it is
 * and a thumbnail, not just a title.
 */

export interface Labels {
  kinds: Record<string, string>;
  count: string;
  none: string;
  loading: string;
  all: string;
}

export interface Hit {
  url: string;
  title: string;
  excerpt: string;
  kind: string;
  image?: string;
  family?: string;
}

type Pagefind = {
  options: (o: Record<string, unknown>) => Promise<void>;
  search: (q: string, o?: Record<string, unknown>) => Promise<{
    results: Array<{ data: () => Promise<RawHit> }>;
    filters?: Record<string, Record<string, number>>;
    unfilteredResultCount?: number;
  }>;
  filters: () => Promise<Record<string, Record<string, number>>>;
};

interface RawHit {
  url: string;
  excerpt: string;
  meta: Record<string, string>;
  filters: Record<string, string[]>;
}

let api: Pagefind | null | false = null;

export async function pagefind(): Promise<Pagefind | false> {
  if (api !== null) return api;
  try {
    const path = '/pagefind/pagefind.js';
    api = (await import(/* @vite-ignore */ path)) as Pagefind;
    await api.options({
      excerptLength: 24,
      // Titles (machine models, page headings) outrank body text.
      ranking: { termFrequency: 0.6, pageLength: 0.6 },
    });
    // Filter counts only come back once the filter index is loaded.
    await api.filters();
  } catch {
    api = false;
  }
  return api;
}

export async function search(q: string, kind = '', limit = 100) {
  const pf = await pagefind();
  if (!pf) return null;
  const res = await pf.search(q, kind ? { filters: { kind } } : {});
  const all = kind ? await pf.search(q) : res;
  const hits: Hit[] = await Promise.all(
    res.results.slice(0, limit).map(async (r) => {
      const d = await r.data();
      return {
        url: d.url,
        title: (d.meta.title ?? d.url).replace(/\s*\|\s*Maven$/, ''),
        excerpt: d.excerpt,
        kind: d.filters.kind?.[0] ?? 'page',
        image: d.meta.image,
        family: d.meta.family,
      };
    }),
  );
  return { hits, total: res.results.length, kinds: all.filters?.kind ?? {} };
}

/** One result row. Pagefind escapes page text and only adds <mark> to excerpts. */
export function renderHit(h: Hit, L: Labels): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'hit';
  const a = document.createElement('a');
  a.className = 'hit__link';
  a.href = h.url;

  const media = document.createElement('span');
  media.className = 'hit__media';
  if (h.image) {
    const img = document.createElement('img');
    img.src = h.image;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 96;
    img.height = 64;
    media.append(img);
  } else {
    media.dataset.kind = h.kind;
  }

  const text = document.createElement('span');
  text.className = 'hit__text';
  const kind = document.createElement('span');
  kind.className = 'hit__kind';
  kind.textContent = h.family ? `${L.kinds[h.kind] ?? ''} · ${h.family}` : (L.kinds[h.kind] ?? '');
  const title = document.createElement('span');
  title.className = 'hit__title';
  title.textContent = h.title;
  const ex = document.createElement('span');
  ex.className = 'hit__excerpt';
  ex.innerHTML = h.excerpt;
  text.append(kind, title, ex);

  a.append(media, text);
  li.append(a);
  return li;
}
