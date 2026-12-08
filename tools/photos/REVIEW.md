# Studio photo review log

A redo is accepted only after a side-by-side check (`node tools/photos/sheet.mjs`) against the brochure original. Rejected redos stay in `out/rejected/` (git-ignored).

Accept when: same parts, panels, labels, colours, count of fans/heads/rollers, and the overall height-to-width proportion within ~3% of the original photo.

Reject when:
- the source is too small to read the parts (under ~500 px wide), so the model invents detail;
- the original photo crops part of the machine and the redo has to invent more than a sliver of it (proportions then come out wrong);
- any part is squashed, stretched, added or removed.

Third-party artwork printed on media in a brochure photo (cartoon characters, other brands) is replaced with neutral print via `EXTRA` in redo.mjs; the machine itself still may not change.

## Decisions, 2026-12-08
- Rejected: a2-dtf-max (247 px source), aj-1903tx, aj-1904tx, aj-1904tx-pro (cropped source, body too narrow), first rm3200max attempt (cabinet squashed; retry accepted).
- Withdrawn after acceptance: aj-1902tx (same cropped-source problem, ~1.54:1 vs the machine's ~1.87:1).
- Third-party art replaced: dtf-super-6202-6203-6204 (Pokémon film → neutral stickers).
- aj-2513t-uv: brochure source is byte-identical to aj-2513-uv; reuses its accepted studio photo (own redo rejected, ~8% flatter).
- Identical brochure sources share one studio photo (md5 checked): as50→as100, a-3202s→a-3204s, a-3202uv→a-3203uv/a-3204uv, aj-1800h→aj-1800ht, aj-2513-uv→aj-2513t-uv. For aj-9060x3-uv/x4-uv/x4-uv-pr the first accepted redo is reused for all three.
- aj-9060x4-uv, aj-9060x4-uv-pr: own redos not used (identical source → aj-9060x3-uv photo).
- Rejected: aj-s580 (stand ~13% shorter relative to the body).
- Rejected: dtf-powder-shaker (source crops the right side; redo invents a large part of it).
- Accepted (last six): em1800, fg3220pro, if1313max, if2513max, rm5200max, mf-9060e. Overall proportion within ~3% of the brochure crop (read off the side-by-side sheets, not machine-measured).
- Rejected: first mf-9060e attempt (button stickers rewritten as invented English); retry with the sticker rule in `EXTRA` accepted.
