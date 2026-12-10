# Machine photos

Every machine on the site shows its photo from the maker's own brochure (`catalogue/images/<id>.webp`, cut from the PDF page; see `catalogue/README.md`).

## Decisions

- 2026-12-10, Nalba: all machine photos are the real catalogue photos. The AI "studio" redos made on 2026-12-08 (41 machines, gpt-image-2 from the brochure photo) are withdrawn and deleted from the repo; they remain in git history before this date. The AI application scenes (`assets/photos/scenes`) are deleted too.
- The six LANQI machines (EM1800, FG3220PRO, IF1313MAX, IF2513MAX, RM3200MAX, RM5200MAX) had callout lines, dots and labels printed over the photo. They are now rendered from the PDF with `tools/photos/from-pdf.mjs`, which draws only the raster images on the page and crops to the photo. Nothing is generated or retouched. The RM3200MAX and RM5200MAX screens show blank because the screen content in the PDF is vector, not part of the photo.
- MF-9060E keeps its earlier cut-out, which has no callouts.
- Known: the DTF Super (A-6202/6203/6204) brochure photo shows cartoon characters on the printed film. That is how the maker printed it; flag to the maker if it should be replaced.
- 2026-12-10, Nalba asked for consistent photos. 30 brochure photos that still had their printed grey background were cut out with `tools/photos/cutout.mjs` (border flood fill, no AI, machine pixels untouched). Checked on a contrasting colour: the fill stops at the machine outline except on three white-bodied machines (double-station heat press base, DTF powder shaker top, AJ-A301 base), where white panels were cleared too. Those three keep `transparent: false` so they are only shown on white frames, where they look whole.
