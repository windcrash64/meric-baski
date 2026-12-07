# Catalogue schema

Contract between the data in this folder and the two sites. `validate.mjs` enforces everything marked **required**.

## Locale rule

Every human-readable string is an object `{ "tr": "...", "en": "..." }` with exactly those two keys, both non-empty. Turkish first, English second. Where the PDF is English, the Turkish is a plain rendering using normal trade vocabulary, not a word-for-word translation. If a source value is Chinese-only, `raw` keeps the original Chinese, `text.en` and `text.tr` are translations, and `translated: true`. (No current value needs that; the brochures turned out to be English.)

## `config.json`

```json
{
  "showManufacturerBrand": true,
  "manufacturerDisplayNames": { "Ainkjet": "Ainkjet", "LANQI": "LANQI", "RUIYIN": "RUIYIN", "Fayon": "Fayon" }
}
```

- `showManufacturerBrand: false` means no page renders a maker name.
- To rename a maker site-wide, edit its display name here. Products only carry the key (`brand`).

## `families.json`

`{ "families": [ { "id", "label": {tr,en}, "file", "count" } ], "total": 72 }`

Family ids: `uv-flatbed`, `uv-hybrid`, `uv-roll`, `uv-dtf`, `dtf`, `textile-tx`, `eco-solvent`, `label`, `specialty`, `dtf-accessory`, `cutting-table`.

## `<family>.json`

`{ "family": { "id", "label" }, "products": [ Product ] }`

## Product

| Field | Type | Notes |
|---|---|---|
| `id`, `slug` | string, **required** | Same value, lowercase ascii with hyphens. Use for URLs and image names |
| `brand` | string, **required** | Manufacturer key, looked up in `config.json`. A single field on purpose |
| `model` | string, **required** | As printed in the spec table (`AJ-1602 UV`, `IF2513MAX`) |
| `variant` | `{tr,en}` or null | Only where one sheet lists the same model name twice (AJ-9060X4 UV) |
| `family` | string, **required** | One of the family ids |
| `scope` | `primary` / `series-catalogue` / `accessory` | `primary` has its own spec sheet; `series-catalogue` only appears in `AIN SERIES PRINTER.pdf`; `accessory` is side equipment |
| `summary` | `{tr,en}`, **required** | One or two sentences, built only from verified values |
| `printsOn` | `{tr,en,source}` or null | Media or materials as stated |
| `applications` | `{tr[],en[],source}` or null | Same length, same order |
| `specs` | object, **required** | All 19 keys of `specs.json` present, each a SpecValue or `null` |
| `speeds` | SpeedValue[] | One entry per printed mode; `[]` if none |
| `extras` | ExtraValue[] | Other stated facts: features, options, configuration |
| `image` | Image, **required** | See below |
| `sources` | `[{file, pages[]}]`, **required** | Every PDF page used for this record |
| `notes` | `{tr,en}` or null | Reader-visible caveat, e.g. which table column was used |
| `openQuestions` | string[] | Internal, English. Do not render |

### SpecValue

```json
{
  "value": 1600,                 // number, or a string such as "900 x 600"; never empty (use null instead of the whole spec)
  "unit": "mm",                  // or null
  "text": { "tr": "Baskı genişliği 63 in. (1600 mm)", "en": "Print width 63 in. (1600 mm)" },   // ready to render
  "raw": "63 in.(1600 mm)",      // exactly as printed
  "source": { "file": "AIN-1602UV(1).pdf", "page": 2 },   // required, 1-based PDF page
  "translated": false            // true only for Chinese-only source text
}
```

`specs.printHeads` also carries `count`, `model`, `options` where the sheet gives them.

Spec keys and their labels live in `specs.json`: `printWidth`, `printArea`, `mediaWidth`, `mediaThickness`, `mediaWeight`, `printHeads`, `colors`, `inkType`, `inkSupply`, `resolution`, `curing`, `interface`, `rip`, `fileFormats`, `power`, `environment`, `dimensions`, `weight`, `packing`.

Key meanings worth knowing: `printWidth` is a roll machine's stated print width; `printArea` is a flatbed's length by width (for the GK-3225 cutting table it holds the cutting area); `mediaWidth` is the maximum material width; `weight` is whatever the sheet calls weight (some sheets only give packing weight, and then `text` says "packing").

### SpeedValue

```json
{
  "mode": { "tr": "...", "en": "..." },   // human label, includes heads / light mode where the sheet does
  "colors": "CMYK",                        // as printed, or null
  "passes": 6,                             // or null
  "resolution": "720x900 dpi",             // or null
  "value": 21,                             // number, range string like "0.5-1", or null
  "unit": "m2/h",                          // required unless value is null
  "raw": "6pass (720*900dpi) 21 m²/h",
  "source": { "file": "...", "page": 2 },
  "translated": false
}
```

`value: null` is used where the sheet gives time per A2 sheet instead of an area rate; `raw` and `mode` carry the statement.

### ExtraValue

`{ "key": "servo-motor", "label": {tr,en}, "text": {tr,en}, "raw", "source": {file,page}, "translated" }`

### Image

```json
{
  "web": "images/aj-1602-uv.webp",
  "width": 1600, "height": 617,
  "transparent": true,                     // page background removed (near-white only, flood-filled from the edges)
  "original": "images/originals/aj-1602-uv/AIN-1602UV_1__p1_obj126.jpg",   // null if deliberately not stored
  "originalNote": null,                    // why original is missing or re-encoded
  "source": { "file": "AIN-1602UV(1).pdf", "page": 1 },
  "sharedWith": null,                      // other product ids that use the same photo (one photo per sheet)
  "treatment": "cropped from the brochure page; near-white page background removed",
  "alt": { "tr": "AJ-1602 UV — UV Rulodan Ruloya", "en": "AJ-1602 UV — UV Roll-to-Roll" }
}
```

Pictures are the vendors' own product photos, cropped from the PDF pages. Nothing is generated or redrawn. Background removal was only applied where the page background around the machine was near-white; elsewhere the photo is left as printed.

## Rules the validator checks

- Every product has `id`, `model`, `family`, `brand`, `scope`; ids are unique; brand exists in `config.json`.
- All 19 spec keys exist in `specs.json` order.
- Every non-null spec, speed, extra, `printsOn`, `applications` and image has `source.file` + integer `source.page` that exists in `source-files.json` (page within the PDF's page count) and, when the PDFs are available locally, the file exists.
- Every text object has non-empty `tr` and `en` and no other keys; applications arrays match in length.
- Image and original files exist.
- No price-like strings (currency codes and symbols, "price", "fiyat", "FOB", "payment") anywhere in the data.
