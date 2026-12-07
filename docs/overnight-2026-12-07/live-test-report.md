# Live test report — 2026-12-07

Four loops against the built site (`npm run build` → `npm run preview` on 127.0.0.1), driven by Playwright Chromium at 360, 768 and 1440 px in Turkish and English. The last two loops found no P0 or P1. July structure and design are kept; every fix below works inside the existing CSS and components.

Nothing left the machine: every request to a host other than 127.0.0.1 was aborted by a Playwright `route`. The only outside request any page attempted was the contact/quote form's `POST https://api.web3forms.com/submit`, fired after a valid fill and aborted (see Forms).

## What each loop ran

1. `npm run build` (exit 0, 205 pages) and `npm run check` (0 errors, 0 warnings, 39 hints).
2. Crawl: all 202 sitemap URLs fetched, every `href`/`src`/`srcset` in their HTML collected (746 unique internal URLs) and requested; `<img>` without `alt` counted.
3. Browser sweep per page and viewport: console errors, failed or 4xx/5xx requests, horizontal overflow (with the offending element), broken images, tap targets under 44 px (inline links inside running text and table cells exempt; a `::before`/`::after` hit-area extender counted).
4. Flows:
   - mobile menu at 360: open, 25 × Tab focus-trap check, Esc closes and returns focus to the toggle, menu link navigates and the menu is gone with scroll unlocked;
   - language switch on 8 page types: target returns 200, equals the `hreflang` alternate, same depth;
   - category → product → Back;
   - finder on /makineler/ and a category: "i3200" narrows the list, "zzqx" shows the zero-results message, clearing restores every card;
   - comparison: anchors resolve, no `undefined/null/NaN` in text, every table scrolls inside its own region at 360;
   - contact and quote forms at 390: empty submit blocked by client validation, bad e-mail rejected, valid fill passes, submit attempt aborted, error message shown, button re-enabled;
   - `tel:` and `wa.me` hrefs match `tel:+<digits>` and `https://wa.me/<digits>?text=`;
   - 404 page returns HTTP 404.
5. Keyboard: Tab through up to 120 stops on home, category, product, comparison, contact and ink in both languages; every focused control must show an outline or box-shadow (element or pseudo-element).
6. axe-core 4.x (WCAG 2.0/2.1/2.2 A+AA + best-practice) on the same 12 pages.
7. Lighthouse mobile (Playwright's Chromium 1255) on home and a product page; category added in loop 3.

Loop 3 ran the sweep on all 202 pages × 3 viewports (606 page loads); loops 1, 2 and 4 on 26 representative pages.

## Loop 1 — findings

| Sev | Where | Finding |
|---|---|---|
| P1 | footer, contact, service, home, sector pages (all locales) | 20 internal links return 404: `/teknik-servis/servis-talebi/`, `/belgeler/`, `/finansman/`, `/ikinci-el/`, `/bilgi/`, `/kurumsal/referanslar/`, `/kurumsal/fuarlar-ve-showroom/`, `/teknik-servis/garanti-kosullari/`, `/teknik-servis/kurulum-ve-egitim/`, `/numune-talebi/` and their EN twins |
| P1 | mobile menu, 360, TR+EN | No focus trap: 17 of 25 Tab presses landed on the page behind the open panel |
| P1 | /makineler/…, 1440, TR | Finder: "i3200" matched 2 of 13 UV flatbeds on TR, 6 on EN. Turkish lower-casing turns the model code I3200 into ı3200 |
| P1 | /uygulamalar/ 768 TR (265 px), /en/applications/ 768 (291 px) and 1440 (19 px) | Horizontal page overflow with reduced motion: visually-hidden cell labels in the sector matrix escaped the table's scroll clip |
| P1 (axe serious) | every page, TR+EN | `color-contrast`: footer credits 4.18:1 (#70747a on #0b0b0c) |
| P1 (axe serious) | every page, TR+EN | `label-content-name-mismatch`: language switch is named "Switch to English" while it shows "TR / EN" |
| P1 | /murekkep-sarf/, both locales | Two identical "AJ-9060X4 UV" rows: two sheets share the model name and the ink table did not show the variant |
| P1 (known) | category pages, 360 | One card per screen in a rail; 13 UV flatbeds = 13 swipes |
| P1 (known) | product, ink, comparison | Spec values repeat their label or carry brochure notes: "Baskı alanı · Baskı boyutu (G x D) 2500 x 1300 mm", "UV mürekkep (UV rulodan ruloya yazıcı)", "(tabloda "Printing Width" satırı)", "(katalog iki model için sırayla "6/8" yazıyor)" |
| P1 (known) | A-6090 UV, A2 DTF MAX pictures | Brochure text cut into the vendor picture ("…ments.", "+W") |
| P2 (axe moderate) | product, TR+EN | `heading-order`: "Uygulamalar" was an h3 directly after the h1 |
| P2 (axe moderate) | comparison, TR+EN | `landmark-unique`: table regions had the same name as their sections |
| P2 | all, 360/768 | Rail buttons 40 × 40 px; standalone accent links ("UV Düz Tabla: tüm modeller ›") 20 px tall; breadcrumb "Home" 34 × 29; "UV ink" 39 × 31 |

Checked and fine in loop 1: no console errors outside the intended 404; all images load and carry `alt`; menu opens, closes on Esc and hands focus back; language switch keeps the page on all 8 types; category → product → Back works; zero-result message appears; forms block empty and invalid input; no `undefined`/`NaN` on the comparison page; focus ring present on every tab stop of the 12 pages. Two first-run failures (menu link and card click "did not navigate") were the harness reading the URL before Astro's client router had swapped the page; fixed in the harness with `waitForURL`, not in the site.

## Fixes

| Fix | Files |
|---|---|
| Vendor pictures cleaned at build time: opaque islands under 0.4% of the largest are erased, faint pixels away from the machine cleared, picture trimmed to the machine + 2%; printed-background pictures lose only a uniform border. `catalogue/images` is untouched | `tools/build-images.mjs`, `public/img/manifest.json` |
| `cleanSpecText()` removes a label the value repeats (moving "(G x D)" behind the figure), brochure remarks, and the machine type inside an ink-type bracket. Words only, no figure changes, `catalogue/*.json` untouched. The "1,9 m sınıfı (… azami baskı genişliği değil)" note is kept on purpose | `src/lib/catalogue.ts`, `src/layouts/InkIndex.astro` |
| Ink table shows the variant under the model | `src/layouts/InkIndex.astro` |
| Family pages on phones list compact rows (picture, model, two figures) instead of a rail; the all-machines page keeps one rail per family | `src/layouts/MachineIndex.astro` |
| Finder folds ı → i in both the search text and the query | `src/layouts/MachineIndex.astro` |
| `PLANNED` route keys + `live()`: service request → contact form, sample request → quote form, the other eight are left out until the page exists | `src/i18n/routes.ts`, Footer, ContactPage, HomePage, ServicePage, ApplicationIndex |
| Focus trap in the open mobile menu | `src/scripts/enhance.ts` |
| Language switch name now starts with the visible text: "TR / EN: English'e geç" | `src/components/nav/Header.astro` |
| Footer credits contrast (70% → 82% mix) | `src/components/nav/Footer.astro` |
| `.table-wrap { position: relative }` so hidden labels stay inside the scroll clip | `src/styles/layout.css` |
| Comparison regions named "<family>: karşılaştırma tablosu" | `src/layouts/ComparePage.astro` |
| Product "Uygulamalar" heading h3 → h2 (same `.eyebrow` look) | `src/layouts/MachinePage.astro` |
| Rail buttons 44 px; invisible `::before` hit areas on accent links, breadcrumb links and the home ink links (text and underline do not move) | `layout.css`, `motion.css`, `Breadcrumb.astro`, `HomePage.astro` |

## Loop 2 — after the first round of fixes

P0 0, P1 3, axe 0. The three P1 were the matrix overflow, still present because the CSS fix had been written after that build; rebuilt and re-run in the same loop: P0 0, P1 0, axe 0. Finder: "i3200" now 6/13 on TR, same as EN. Screenshots read: category at 360 shows 13 rows in about 3 000 px instead of a 13-card rail; product spec table reads "2500 x 1300 mm (G x D)"; ink table rows are distinct; comparison tables scroll inside their region.

## Loop 3 — whole site

All 202 pages × 360/768/1440: P0 0, P1 0, axe 0 violations on the 12 audited pages, 0 broken links of 746, 0 images without alt, 0 console errors, 0 overflow. 309 P2 tap findings, all the breadcrumb "Home" link (EN) and the home "UV ink" link; both fixed afterwards.

## Loop 4 — confirmation

P0 0, P1 0, P2 12, axe 0. Every flow in the list above passes in both languages.

The 12 remaining P2 are inline links inside the form's consent sentence ("KVKK Aydınlatma Metni", "privacy notice") and the e-mail address in running text on the quote page: 19–22 px tall, inside a sentence, which WCAG 2.5.8 exempts. Left as they are.

## Numbers before → after

| | Before (loop 1 / commit 6c7ab88) | After (loop 4) |
|---|---|---|
| axe violations, 12 pages | 28 (24 serious: 12 contrast, 12 label-name; 4 moderate) | 0 |
| Internal links returning 404 | 20 | 0 |
| Pages with horizontal overflow | 2 (3 viewport cases) | 0 |
| Lighthouse mobile, home (P / A11y / BP / SEO) | 100 / 97 / 100 / 100, LCP 1.5 s, CLS 0.011 | 100 / 100 / 100 / 100, LCP 1.5 s, CLS 0.013 |
| Lighthouse mobile, product AJ-2513 UV | 100 / 95 / 100 / 100, LCP 0.9 s, CLS 0.011 | 100 / 100 / 100 / 100, LCP 0.9 s, CLS 0.023 |
| Lighthouse mobile, category UV flatbed | not measured | 100 / 100 / 100 / 100, LCP 0.9 s (one run gave 76 with 1 240 ms TBT; two re-runs gave 100 and 0 ms, so it was host noise) |

Lighthouse ran against the local preview, not Vercel; network timing on the real host will differ.

## Not fixed, and why

- **Placeholder phone and WhatsApp numbers** (`+90 212 000 00 00`, `+90 532 000 00 00`). Hrefs are well-formed; the numbers are on Nalba's decision list.
- **Comparison page has no add/remove/filter.** It was built as one static table per family; there is nothing to add or remove. Tested what exists: anchors, scroll regions, long variant names, dash for missing values.
- **Small vendor pictures stay small.** 21 pictures are under 450 px wide (smallest 247 px). The brochures hold nothing larger, so a better source has to come from the maker.
- **AJ-1301TX picture** has thin fragments of the neighbouring brochure image at both edges. It has a printed background, so the island cleanup does not apply; it needs a manual crop or a new source.
- **One spec stays in English on the TR page:** the colours row "Color, W, color, V" of AJ-9060X4 UV (Pr), as the sheet prints it.
- **Planned pages** (documents, financing, used machines, references, trade fairs, insights, warranty, installation & training) are hidden, not built. Remove a key from `PLANNED` in `src/i18n/routes.ts` when its page exists.

## Screenshots

22 PNGs in this folder, from loop 4 (full page): `home`, `category`, `product`, `sparse` (A-3203UV, a short sheet), `compare`, `ink`, `contact`, at 360 and 1440 TR plus selected EN and 768.

## Layout pass (2026-12-07)

Scope: how card collections are laid out per screen size. Fonts, colours, spacing, section numbering and the hero slider are unchanged. Evidence note: `C:\work\atlas\30-knowledge\research\2026-12-07-mobile-card-layouts.md` (a rail only for a short set with a visible peek; long sets are grids or lists; no evidence for paged 2x2 swipers or tall multi-row scrollers, so none were built).

### Matrix as built

| Collection | Phone 360-430 | Tablet 768 | Desktop 1280-1440 |
|---|---|---|---|
| Home 02 Makineler, 11 families | 2-column grid of tiles (photo, name, "13 model") + 12th tile "Tüm makineler / All machines" (72, 11 families): 6 rows of 2 | 3 columns, 4 rows | 4 columns, 3 rows, static |
| Home 01 Uygulamalar, 6 sectors | 2 x 3 | 3 x 2 | 3 x 2 (the body column is 9/12 wide, 6 across would be ~140 px each) |
| /makineler/ per family | up to 4 products: 2-column tiles (a lone product is a full-width row). More: one-row rail, cards 72vw (65-73 px of the next card visible), "1 / 8" counter, last card "Tümünü gör" | up to 4: 2 columns. More: rail, cards 42vw, previous/next buttons always visible | static grid, 3 columns at 1024, 4 from 1280, all products, no rail |
| Family pages | compact rows (unchanged) | 2-column cards | 3 columns at 1024, 4 from 1280 |
| Related machines (product page) | up to 4: 2 columns. More: rail of at most 8, 72vw, counter, last card "Tümünü gör" | rail, 42vw, buttons | static 4-up |

Deviations from the brief, each deliberate:
- A rail never holds more than 8 cards (the research caps it at 6-8; NN/g: last item within 3-4 steps). Textile has 22 products, UV flatbed 13: the rail shows 8 and the closing card links to the family. The counter reads "3 / 8", not "3 / 13". Desktop grids show every product, and while the finder box has a query the rails turn into a plain grid so no match hides behind the cap.
- Card width on tablet is 42vw, not 44vw: at 44vw only 14 px of the third card showed; at 42vw about 46 px does.
- Phone rail cards drop the tagline and show three spec rows (the full card was about 660 px tall; a tall row eats the vertical scroll, Baymard #1096).
- Contact page channel cards were a phone rail only because they shared the global `.cards` rule; with that rule gone they stack on a phone (4 short cards) and are 2 / 4 columns above.

### Rail behaviour (reused `RailHead.astro` + `rails()` in `enhance.ts`, no second implementation)

Scroller is `role="region"` with the family name as `aria-label`; `scroll-snap-type: x mandatory` on equal cards, `scroll-snap-align: start`, `scroll-padding-inline` = page margin; no autoplay, no dots; counter is text; buttons are native `<button>`s at 44 x 44, hidden on phones, always visible at 768+; `prefers-reduced-motion` switches scrolling to instant. Focusing a card brings all of it inside the gutter (explicit `focusin` correction).

### Fixes found while verifying

- Reveal sections at ~20% opacity: with `reduce` applied after load (or sampled in the first 200 ms) the reduced-motion CSS faded 0 to 1 over 200 ms. Now `transition: none`, the hidden state is never armed when the preference is set, and a later change shows everything at once. Measured: 15 of 15 `.reveal` elements at opacity 1 at 30 ms (before: 15 of 15 below 0.99 until 300 ms). With `reduce` set before load: 0 below 1 at load, +150 ms, +550 ms and after a full-page capture, on home, /makineler/, EN home and a product page.
- /makineler/ CLS 0.152: the finder box and the rail counter appeared after JS ran. Both now reserve space and become visible when ready. CLS is 0.019.
- 5 px page overflow at exactly 1280 px (EN header: tel + WhatsApp shown, labels longer). Link gap tightened between 1280 and 1359.
- axe found the "72" on the all-machines tile at 2:1; it is now full ink.

### Results (build at commit time)

| Check | Result |
|---|---|
| `npm run build` | exit 0, 205 pages |
| `npm run check` | 0 errors, 0 warnings (39 existing hints) |
| axe-core (wcag2a/aa, 2.1, 2.2 AA, best-practice), 6 page types x TR/EN x 360/390/768/1280/1440 = 60 runs | 0 violations |
| Horizontal page overflow, same 60 captures | 0 |
| Truncated text in tiles / card titles / spec cells, same 60 | 0 |
| Tap targets under 44 px inside the new components | 0 (the remaining small hits are the hero dots and breadcrumb/body links that already extend their hit area with `::before`) |
| Keyboard, Tab through the first rail on /makineler/ and the related rail on a product page, 390 and 768, TR and EN | all 36 stops fully inside the scroller, 2 px focus outline on every card, the last stop is the "see all" card |
| Finder with a query at 390 / 768 / 1440 | "textil" 22 of 72, "i3200" 47 of 72, no overflow, clearing restores the rails |
| Lighthouse mobile (Playwright Chromium 1255, local server; two runs each, identical) | / and /en/: 99 / 100 / 100 / 100, LCP 1.8 s, CLS 0.019. /makineler/: 96 / 100 / 100 / 100, LCP 2.3 s, CLS 0.019. /en/machines/: 96 / 100 / 100 / 100, LCP 2.3 s, CLS 0.019 |

Method: static server on 127.0.0.1, Playwright with every non-127.0.0.1 request aborted, `reducedMotion: reduce` for the captures, pages scrolled once so lazy images load. Two critique passes on the PNGs: pass 1 found the right-aligned spec values in the two-column tiles, 660 px-tall rail cards, empty images (lazy loading in the capture), the 14 px tablet peek; pass 2 (after fixes) found the finder overflow of 10 px at 390 and the "72" contrast. Both lists were fixed and re-measured.

Lighthouse ran against a local server, not Vercel. Performance on /makineler/ is lower than home because 7 rails of 9 cards each load their images.

### Screenshots

`layout-2026-12-07/`: home, machines, family (UV flatbed), product (AJ-2513 UV) x TR/EN x 390 and 1440, full page. 390 shots are 1:1; 1440 shots are downscaled to 720 px wide to stay under the size limit (3.3 MB total).
