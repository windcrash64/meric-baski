# Maven catalogue data

One catalogue, two sites. The company site (Maven) and the brand site (Baskı Sistemleri) both read these files; neither keeps its own copy of a spec.

Built 2026-12-07 from the 22 Ainkjet/AIN brochures in `brochures for Kemal/` and the 9 files in `meric-baski-new-pdfs-2026-12-07/` (7 LANQI sheets, RUIYIN MF-9060E, the Fayon GK-3225 quotation). Every spec value says which PDF page it came from. Where a page did not print a value, the field is `null`; nothing was filled in from memory or from "typical" figures.

## Files

| File | What it is |
|---|---|
| `config.json` | `showManufacturerBrand` (true/false) and `manufacturerDisplayNames`. One switch to show, hide or rename the maker site-wide |
| `families.json` | Family list with TR/EN labels, file name and product count. Start here |
| `<family>.json` | One file per family, `{ family, products[] }` |
| `specs.json` | Order and TR/EN labels of the 19 spec keys, so both sites render spec tables the same way |
| `source-files.json` | PDF page counts; used by the validator |
| `schema.md` | Field-by-field contract |
| `validate.mjs` | `node catalogue/validate.mjs` (optional argument: folder holding the PDFs, default `C:/work/files`) |
| `images/<product-id>.webp` | Web image per product |
| `images/originals/<product-id>/` | Untouched embedded image (or lossless re-encode, see below). Shared images live under the first product of the group |

## How the sites should read it

```js
import config from '../catalogue/config.json';
import families from '../catalogue/families.json';
const products = families.families.flatMap(f => JSON.parse(readFileSync("catalogue/" + f.file)).products);

// brand: one place, one switch
const maker = config.showManufacturerBrand ? config.manufacturerDisplayNames[p.brand] : null;

// text: always pick by locale, never concatenate across keys
const label = p.summary[locale];            // 'tr' | 'en'
const heads = p.specs.printHeads?.text[locale] ?? '—';
```

Rules both sites should follow:

- **Brand is data, not markup.** Render `p.brand` only through the `config` lookup above. Model codes (`AJ-1602 UV`, `IF2513MAX`, `GK-3225`) are a separate field and stay; they carry the maker's prefix, which is a decision for Nalba (see open questions).
- **Null means "not printed".** Show a dash or hide the row; do not hide the product. 34 of 72 products have 14 or more of the 19 spec slots empty, almost all series-catalogue entries.
- **Speeds are a list.** `speeds[]` carries one entry per mode (pass count, resolution, heads). Never collapse it to one number on a product page. A few entries have `value: null` because the sheet gives time per A2 sheet, not m2/h; their `mode` text says so.
- **`scope`** tells you how much to trust the depth: `primary` has its own spec sheet, `series-catalogue` only appears in the AIN SERIES PRINTER catalogue (few specs, "1.9 m" style class widths), `accessory` is DTF side equipment. Category pages can list all three; comparison tables work best on `primary` only.
- **`openQuestions` and `image.treatment` are internal.** Do not render them.
- **No cost figures of any kind exist in this data, by design.** The GK-3225 record lists its configuration and optional tools by name only.
- Images: `image.transparent` tells you whether the page background was removed (works on any background) or left as printed (light grey gradient; place on white or a light tile).

## Counts

| Family id | Label (TR / EN) | Products | File |
|---|---|---|---|
| `uv-flatbed` | UV Düz Tabla / UV Flatbed | 13 | `uv-flatbed.json` |
| `uv-hybrid` | Hibrit UV (rulo ve tabla) / Hybrid UV (roll and board) | 6 | `uv-hybrid.json` |
| `uv-roll` | UV Rulodan Ruloya / UV Roll-to-Roll | 9 | `uv-roll.json` |
| `uv-dtf` | UV DTF / UV DTF | 2 | `uv-dtf.json` |
| `dtf` | DTF (Film Transfer) / DTF (Film Transfer) | 6 | `dtf.json` |
| `textile-tx` | Süblimasyon ve Tekstil (TX) / Sublimation and Textile (TX) | 22 | `textile-tx.json` |
| `eco-solvent` | Eko Solvent / Eco-Solvent | 5 | `eco-solvent.json` |
| `label` | Etiket Baskı / Label Printing | 1 | `label.json` |
| `specialty` | Özel Baskı (silindir, 3D doku) / Specialty (cylinder, 3D texture) | 2 | `specialty.json` |
| `dtf-accessory` | DTF Yan Ekipman / DTF Accessories | 5 | `dtf-accessory.json` |
| `cutting-table` | Kesim Masası / Cutting Table | 1 | `cutting-table.json` |

Total **72 products**: 37 `primary`, 30 `series-catalogue`, 5 `accessory`. By maker: Ainkjet 64, LANQI 6, RUIYIN 1, Fayon 1. 651 non-null spec values, 234 speed entries, 481 extra facts (features, options, configuration), every one with a PDF page.

None of the brochures turned out to have Chinese-only spec text (only some file names are Chinese), so no value carries `translated: true`. The field is in the contract in case a later sheet needs it.

## Product to source PDF

`source` lists every PDF page used for the record; `image` is where the picture was taken from. File names are exactly as in the shared folder. Series-catalogue records all cite `AIN SERIES PRINTER.pdf`.

| id | Model | Brand | Family | Scope | Source PDF and pages | Image source |
|---|---|---|---|---|---|---|
| `a-6090-uv` | A-6090 UV | Ainkjet | uv-flatbed | primary | AIN-6090 灰绿色 自动定位.pdf p.2,3,4,5,6 | AIN-6090 灰绿色 自动定位.pdf p.2 |
| `aj-2513-uv` | AJ-2513 UV | Ainkjet | uv-flatbed | primary | AIN-2513UV-01(3)(1)(3)(1)(1).pdf p.1,2 | AIN-2513UV-01(3)(1)(3)(1)(1).pdf p.1 |
| `aj-2513t-uv` | AJ-2513T UV | Ainkjet | uv-flatbed | primary | AIN-2513UV-01(3)(1)(3)(1)(1).pdf p.1,2 | AIN-2513UV-01(3)(1)(3)(1)(1).pdf p.1 |
| `aj-3220` | AJ-3220 | Ainkjet | uv-flatbed | primary | AJ-3220UV(1).pdf p.1,2 | AJ-3220UV(1).pdf p.1 |
| `aj-9060x3-uv` | AJ-9060X3 UV (3 heads (W, C, V)) | Ainkjet | uv-flatbed | primary | AIN AJ-9060X4 UV (1).pdf p.2,3,4,5,6 | AIN AJ-9060X4 UV (1).pdf p.2 |
| `aj-9060x4-uv` | AJ-9060X4 UV (4 heads, 2 × I1600-U1 on white (coating ink)) | Ainkjet | uv-flatbed | primary | AIN AJ-9060X4 UV (1).pdf p.2,3,4,5,6 | AIN AJ-9060X4 UV (1).pdf p.2 |
| `aj-9060x4-uv-pr` | AJ-9060X4 UV (4 heads, list with a Pr head) | Ainkjet | uv-flatbed | primary | AIN AJ-9060X4 UV (1).pdf p.2,3,4,5,6 | AIN AJ-9060X4 UV (1).pdf p.2 |
| `fg3220pro` | FG3220PRO | LANQI | uv-flatbed | primary | LANQI FG3220PRO.pdf p.1 | LANQI FG3220PRO.pdf p.1 |
| `if1313max` | IF1313MAX | LANQI | uv-flatbed | primary | LANQI IF1313MAX.pdf p.1 | LANQI IF1313MAX.pdf p.1 |
| `if2513max` | IF2513MAX | LANQI | uv-flatbed | primary | LANQI IF2513MAX.pdf p.1; LANQI IF2513MAX (1).pdf p.1 | LANQI IF2513MAX.pdf p.1 |
| `mf-9060e` | MF-9060E | RUIYIN | uv-flatbed | primary | RUIYIN MF9060E.pdf p.1 | RUIYIN MF9060E.pdf p.1 |
| `aj-6090uv-pro` | AJ-6090UV PRO | Ainkjet | uv-flatbed | series-catalogue | AIN SERIES PRINTER.pdf p.2 | AIN SERIES PRINTER.pdf p.2 |
| `aj-a301` | AJ-A301 | Ainkjet | uv-flatbed | series-catalogue | AIN SERIES PRINTER.pdf p.4 | AIN SERIES PRINTER.pdf p.4 |
| `aj-1800h` | AJ-1800H | Ainkjet | uv-hybrid | primary | AJ-1800H 1800HT (1)(1)(1)(2).pdf p.1,2 | AJ-1800H 1800HT (1)(1)(1)(2).pdf p.1 |
| `aj-1800ht` | AJ-1800HT | Ainkjet | uv-hybrid | primary | AJ-1800H 1800HT (1)(1)(1)(2).pdf p.1,2 | AJ-1800H 1800HT (1)(1)(1)(2).pdf p.1 |
| `aj-3200hs` | AJ-3200HS | Ainkjet | uv-hybrid | primary | AJ-3200HS.pdf p.1,2 | AJ-3200HS.pdf p.1 |
| `em1800` | EM1800 | LANQI | uv-hybrid | primary | LANQI EM1800.pdf p.1 | LANQI EM1800.pdf p.1 |
| `rm3200max` | RM3200MAX | LANQI | uv-hybrid | primary | LANQI RM3200MAX.pdf p.1 | LANQI RM3200MAX.pdf p.1 |
| `rm5200max` | RM5200MAX | LANQI | uv-hybrid | primary | LANQI RM5200MAX.pdf p.1 | LANQI RM5200MAX.pdf p.1 |
| `a-3202uv` | A-3202UV | Ainkjet | uv-roll | primary | AIN-3202 3203 3204UV .pdf p.1,2 | AIN-3202 3203 3204UV .pdf p.1 |
| `a-3203uv` | A-3203UV | Ainkjet | uv-roll | primary | AIN-3202 3203 3204UV .pdf p.1,2 | AIN-3202 3203 3204UV .pdf p.1 |
| `a-3204uv` | A-3204UV | Ainkjet | uv-roll | primary | AIN-3202 3203 3204UV .pdf p.1,2 | AIN-3202 3203 3204UV .pdf p.1 |
| `aj-1602-uv` | AJ-1602 UV | Ainkjet | uv-roll | primary | AIN-1602UV(1).pdf p.1,2 | AIN-1602UV(1).pdf p.1 |
| `aj-1902uv` | AJ-1902UV | Ainkjet | uv-roll | primary | AJ-1902UV.pdf p.1,2 | AJ-1902UV.pdf p.1 |
| `aj-1904e-uv` | AJ-1904E UV | Ainkjet | uv-roll | primary | AJ-1904E UV.pdf p.1,2 | AJ-1904E UV.pdf p.1 |
| `aj-1903uv` | AJ-1903UV | Ainkjet | uv-roll | series-catalogue | AIN SERIES PRINTER.pdf p.9 | AIN SERIES PRINTER.pdf p.9 |
| `aj-1904uv` | AJ-1904UV | Ainkjet | uv-roll | series-catalogue | AIN SERIES PRINTER.pdf p.9 | AIN SERIES PRINTER.pdf p.9 |
| `aj-6800t-uv` | AJ-6800T UV | Ainkjet | uv-roll | series-catalogue | AIN SERIES PRINTER.pdf p.14 | AIN SERIES PRINTER.pdf p.14 |
| `a-600-pro` | A-600 Pro | Ainkjet | uv-dtf | primary | Ainkjet-600 Pro 灰绿色新外观 (1).pdf p.1,2,3,4,5,6,7 | Ainkjet-600 Pro 灰绿色新外观 (1).pdf p.2 |
| `a3-uv-dtf` | A3 UV DTF | Ainkjet | uv-dtf | series-catalogue | AIN SERIES PRINTER.pdf p.7 | AIN SERIES PRINTER.pdf p.7 |
| `dtf-super-6202-6203-6204` | A-6202/6203/6204 | Ainkjet | dtf | primary | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.1,2,3,5,6,7,11 | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.3 |
| `808-dtf-max` | 808 DTF MAX | Ainkjet | dtf | series-catalogue | AIN SERIES PRINTER.pdf p.7 | AIN SERIES PRINTER.pdf p.7 |
| `a2-dtf-max` | A2 (42cm) DTF MAX | Ainkjet | dtf | series-catalogue | AIN SERIES PRINTER.pdf p.7 | AIN SERIES PRINTER.pdf p.7 |
| `a3-dtf-max` | A3 (30cm) DTF MAX | Ainkjet | dtf | series-catalogue | AIN SERIES PRINTER.pdf p.7 | AIN SERIES PRINTER.pdf p.7 |
| `a301dtf` | A301DTF | Ainkjet | dtf | series-catalogue | AIN SERIES PRINTER.pdf p.7 | AIN SERIES PRINTER.pdf p.7 |
| `aj-606-max` | AJ-606 MAX | Ainkjet | dtf | series-catalogue | AIN SERIES PRINTER.pdf p.7 | AIN SERIES PRINTER.pdf p.7 |
| `aj-1902tx` | AJ-1902TX | Ainkjet | textile-tx | primary | AJ-1902TX.pdf p.1,2 | AJ-1902TX.pdf p.1 |
| `aj-1903tx` | AJ-1903TX | Ainkjet | textile-tx | primary | AJ-1903TX&1904TX.pdf p.1,2 | AJ-1903TX&1904TX.pdf p.1 |
| `aj-1904tx` | AJ-1904TX | Ainkjet | textile-tx | primary | AJ-1903TX&1904TX.pdf p.1,2 | AJ-1903TX&1904TX.pdf p.1 |
| `aj-1904tx-pro` | AJ-1904TX Pro | Ainkjet | textile-tx | primary | AJ-1904TX Pro.pdf p.1,2 | AJ-1904TX Pro.pdf p.1 |
| `aj-1908tx` | AJ-1908TX | Ainkjet | textile-tx | primary | AJ-1908TX 黑灰(1).pdf p.1,2 | AJ-1908TX 黑灰(1).pdf p.1 |
| `aj-2008tx-plus` | AJ-2008TX Plus | Ainkjet | textile-tx | primary | AJ-2008TX Plus 黑灰_复制.pdf p.1,2 | AJ-2008TX Plus 黑灰_复制.pdf p.1 |
| `aj-1301tx` | AJ-1301TX | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.13 | AIN SERIES PRINTER.pdf p.13 |
| `aj-1904txq` | AJ-1904TXQ | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.12 | AIN SERIES PRINTER.pdf p.12 |
| `aj-1906s-pro` | AJ-1906S Pro | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-1908s-pro` | AJ-1908S Pro | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-1912tx-plus` | AJ-1912TX Plus | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-2008tx-pro` | AJ-2008TX Pro | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-2016tx-pro` | AJ-2016TX Pro | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-2216tx-plus` | AJ-2216TX Plus | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-3202pf` | AJ-3202PF | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.8 | AIN SERIES PRINTER.pdf p.8 |
| `aj-3202tx` | AJ-3202TX | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.8 | AIN SERIES PRINTER.pdf p.8 |
| `aj-3203pf` | AJ-3203PF | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.8 | AIN SERIES PRINTER.pdf p.8 |
| `aj-3203tx` | AJ-3203TX | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.8 | AIN SERIES PRINTER.pdf p.8 |
| `aj-3204pf` | AJ-3204PF | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.8 | AIN SERIES PRINTER.pdf p.8 |
| `aj-3204tx` | AJ-3204TX | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.8 | AIN SERIES PRINTER.pdf p.8 |
| `aj-3208tx-pro` | AJ-3208TX Pro | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `aj-3216tx-plus` | AJ-3216TX Plus | Ainkjet | textile-tx | series-catalogue | AIN SERIES PRINTER.pdf p.11 | AIN SERIES PRINTER.pdf p.11 |
| `a-3202s` | A-3202S | Ainkjet | eco-solvent | primary | AIN-3202 3203 3204S .pdf p.1,2 | AIN-3202 3203 3204S .pdf p.1 |
| `a-3204s` | A-3204S | Ainkjet | eco-solvent | primary | AIN-3202 3203 3204S .pdf p.1,2 | AIN-3202 3203 3204S .pdf p.1 |
| `aj-1602s` | AJ-1602S | Ainkjet | eco-solvent | primary | AJ-1602S(1)(1)(1).pdf p.1,2 | AJ-1602S(1)(1)(1).pdf p.1 |
| `aj-1902s` | AJ-1902S | Ainkjet | eco-solvent | primary | AJ-1902S.pdf p.1,2 | AJ-1902S.pdf p.1 |
| `aj-1904s` | AJ-1904S | Ainkjet | eco-solvent | series-catalogue | AIN SERIES PRINTER.pdf p.9 | AIN SERIES PRINTER.pdf p.9 |
| `aj-330e` | AJ-330E | Ainkjet | label | primary | AJ-330E.pdf p.1,2 | AJ-330E.pdf p.1 |
| `aj-360c` | AJ-360C | Ainkjet | specialty | series-catalogue | AIN SERIES PRINTER.pdf p.16 | AIN SERIES PRINTER.pdf p.16 |
| `aj-s580` | AJ-S580 | Ainkjet | specialty | series-catalogue | AIN SERIES PRINTER.pdf p.17 | AIN SERIES PRINTER.pdf p.17 |
| `6090ct` | 6090CT | Ainkjet | dtf-accessory | accessory | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.10 | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.10 |
| `as50` | AS50 | Ainkjet | dtf-accessory | accessory | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.8 | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.8 |
| `as100` | AS100 | Ainkjet | dtf-accessory | accessory | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.8 | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.8 |
| `double-station-heat-press` | Double-station Electric Heat Press Machine | Ainkjet | dtf-accessory | accessory | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.9 | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.9 |
| `dtf-powder-shaker` | New DTF Powder Shaker | Ainkjet | dtf-accessory | accessory | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.4,5 | AIN DTF SUPER  新款抖粉机器 黑白.pdf p.4 |
| `gk-3225` | GK-3225 | Fayon | cutting-table | primary | quotation sheet for 3225.pdf p.1 | quotation sheet for 3225.pdf p.1 |

## What was reused from `archive/chatgpt-dec-2026`

The archive's `maven-update/catalog/catalog.json` has 53 records. Each one was matched to the PDFs and every spec value plus its page citation was re-read against the page image.

| Result | Count |
|---|---|
| Values and citations confirmed | 147 |
| Corrected | 23 |
| Dropped | 0 |
| Archive records checked | 53 of 53 (one counted twice because it sits in two groups) |

The corrections are mostly page numbers: the archive cited the cover page where the spec table is on page 2 (or 3 or 4). Content corrections: the AJ-1602S ink (archive said CMYK only, the sheet says CMYK / CMYKLcLmLkLLK), the AJ-2513 pair (Ricoh Gen5/Gen6 belongs to AJ-2513, T3200 to AJ-2513T; "T3200 optional" is only on the cover), the A-600 Pro (the sheet gives media width, not print width), the A3 UV DTF (colours were filed as ink), and AJ-1904TX Pro (archive speed matched only the cover; the table disagrees; both are kept). The archive records carried only 2 to 5 values each, so the bulk of this catalogue is new transcription, not reuse. The archive's family split ("sublimation" for all TX machines, "label", "accessory", "consumable") was not kept as is; see `families.json`.

Not carried over: the archive's consumable records (DTF ink, PET film, hot-melt powder) have no specs in the PDFs beyond names, so they are not products. They are listed as consumables seen in the DTF Super brochure (p.6-7) and in the TX sheets for the sublimation ink and heat transfer paper.

## How it was checked

- Text was pulled with `pdftotext -layout` where a text layer exists (7 LANQI/RUIYIN sheets, the quotation, part of the DTF Super brochure). Most Ainkjet brochures are image-only, so their tables were read from page renders at 2000+ px by zoomed crop, not OCR.
- The transcription was done per brochure group, then two products (AJ-3220 and AJ-1908TX) were re-read against the page by a second pass; all values matched. The rest rely on the first reading and the validator, so treat a surprising number as a reason to look at the cited page.
- Run `node catalogue/validate.mjs`. Last run: 72 products in 11 families, 651 spec values, 234 speed entries, 481 extras, OK (page numbers checked against `source-files.json`, files checked on disk).

## Open questions

1. **Manufacturer names and logos (decision for Nalba).** Whether Maven may show Ainkjet, LANQI, RUIYIN and Fayon names is still open (`YETKILI-SORULARI.md`). The name is one field per product plus `config.json`: set `showManufacturerBrand` to `false` and no page shows a maker. Two things the switch does not cover: model codes start with the maker's prefix (AJ-, A-, AS...), and several product photos show a maker logo on the machine body (AIN/ORIC on most Ainkjet shots, LANQI on 6 LANQI sheets, RUIYIN, KARTECH on the GK-3225 photo). If the answer is "no logos", those images need a different source.
2. **Photos that show another maker's name.** The AJ-2513 UV / 2513T UV brochure photo shows a "GAZELLE" label on the machine. The GK-3225 photo shows "KARTECH" while the quotation header says Henan Fayon Tech. The A-600 Pro and DTF Super sheets are branded AINKJET/ORIC (oricsystems.com) beside the AIN logo. Needs Kemal's confirmation of who actually makes what before these photos go public.
3. **LANQI IF2513MAX has two files.** They are the same sheet: pdftotext output identical, rendered pages identical in the table, captions and title; only ~450 pixels inside photos differ (JPEG re-encoding; 10.3 MB vs 12.6 MB). One record, cited to `LANQI IF2513MAX.pdf`, no conflicting values.
4. **AJ-9060X4 UV table has three columns** (X3, X4, X4 with a different head list that ends in "Pr", not explained). Three records: `aj-9060x3-uv`, `aj-9060x4-uv`, `aj-9060x4-uv-pr`. Which X4 is the standard order, and what "Pr" means, needs the supplier. The cover says AJ-9060X4 UV, the product page AJ-9060UV; the table's model strings were used. Speed is only "A2 sheet in 3 minutes", so no m2/h figure. The packing line is labelled "Rack Weight" but is a size.
5. **Possible same machine under two names, both kept:** AJ-6090UV PRO (series) vs A-6090 UV (own sheet); AJ-1904UV (series) vs AJ-1904E UV (own sheet); AJ-2008TX Pro (series) vs AJ-2008TX Plus (own sheet). The catalogue never says they are the same.
6. **Brochures that contradict themselves, both values recorded:** AJ-1904TX Pro (cover 110 m2/h at 3 pass, 360x1800 dpi; table 100 and 360x1080); AJ-1908TX and AJ-2008TX Plus 2-pass (chart 180, table 225); AJ-1902UV heads (spec table I1600-U1 with i3200-U1 optional, cover and bars say I3200-U1); AJ-1904E UV (cover 48/41/32 m2/h by pass; table 41/32/22 with no pass counts); A-6090 two unlabelled speed columns (A2 in 10 and 5 min); AJ-1602 UV dimensions (30 in. against 680 mm depth) and packing weight (300 and 320 kg under one label).
7. **LANQI sheets.** RM3200MAX and RM5200MAX label the internal/external light rows in opposite order, so one set of labels may be swapped. EM1800 shows 75 m2/h for Konica 4-pass external light but 32 at 6-pass; recorded as printed. RM5200MAX's inner header reads "RM5300MAX"; the spec table says RM5200MAX. The RM machines describe themselves as hybrid UV and also roll-fed, so they sit in `uv-hybrid`; they could be `uv-roll`. The EM/RM "print height 48 mm / 180 mm" lines do not say maximum media thickness, so `mediaThickness` is null there; FG and IF sheets state 100 mm thickness outright.
8. **MF-9060E (RUIYIN).** V, FS and MV in the colour captions are not spelled out; one RIP name reads RIIN or RlIN; no curing, resolution or ink-type line.
9. **Series-catalogue entries.** "1.9 m", "3.2 m" and similar are class labels, not stated maximum widths (stored as nominal values with that caveat in the text). Head counts and speeds for grouped models (3202/3203/3204, 1906/1908, 2008/2016) are assigned by position on the page, the 3203 has none of its own. AJ-1912TX Plus: cover chips show six colours, the table eight. A2 DTF MAX: max print size 430 mm vs max width 420 mm.
10. **TX machines.** The 1902, 1903, 1904 and 1904 Pro sheets say "Sublimation Printer" and never name the media; only the 1908TX and 2008TX Plus say heat transfer paper. None mentions direct-to-textile printing beyond a generic line. They are filed under `textile-tx` because that is the series name; the page copy should say sublimation unless Kemal confirms otherwise. AJ-1903TX vs 1904TX: head count is printed as "Three/Four" and assigned by model order; the 80 and 54 m2/h speeds sit on the 1904TX only.
11. **Fayon GK-3225.** The quotation is internal. Only working size, countertop type and configuration were taken; tool options are listed by name only. The original image is not stored because the whole raster contains the supplier letterhead; the stored web image is cropped to the machine. The machine does not print, so `printArea` holds its cutting area (the text says so).
12. **6090CT** (cutting machine inside the DTF Super brochure) is filed as `dtf-accessory`; it could sit with `cutting-table`. **AS50:** title and table say AS50, one paragraph says JS50.
13. **LANQI and RUIYIN records have no `applications` or `printsOn`:** the sheets show application photos without a text list.
14. **Repo weight.** `images/originals/` is about 49 MB because the LANQI sheets embed 2 to 4 MB JPEGs and eight embedded images are stored in the PDF as raw bitmaps. Those eight were re-encoded as lossless WebP (56 original files in total; pixel-identical, noted in `image.originalNote`); everything else is the PDF's own JPEG bytes. If the repo needs to stay small, the originals folder can move to the shared drive; nothing reads it at runtime.
