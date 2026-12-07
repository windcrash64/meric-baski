/**
 * One factual line per catalogue family: what the process is, not why to buy it.
 * Shared by the machines index and the home page. Family names come from
 * catalogue/families.json; only these descriptions live here.
 */
import type { Locale } from '../config/site';

export const FAMILY_ROLE: Record<string, Record<Locale, string>> = {
  'uv-flatbed': {
    tr: 'Sabit tablada levha ve parçaya doğrudan UV baskı: cam, ahşap, metal, plastik.',
    en: 'Direct UV printing onto sheet and parts on a fixed bed: glass, wood, metal, plastic.',
  },
  'uv-hybrid': {
    tr: 'Tek şasede rulo ve levha. Levha tarafında kalınlık sınırı düz tablalardan düşük.',
    en: 'Roll and rigid sheet on one chassis. The sheet side takes less thickness than a flatbed.',
  },
  'uv-roll': {
    tr: 'Esnek malzemeye UV baskı, rulodan ruloya: branda, folyo, duvar kaplaması.',
    en: 'UV printing onto flexible media, roll to roll: banner, vinyl, wallcovering.',
  },
  'uv-dtf': {
    tr: 'A filme UV baskı, B filmle laminasyon; ısı veya pres olmadan yapışan kristal etiket.',
    en: 'UV print on A film, laminated with B film: a crystal label that sticks without heat or press.',
  },
  dtf: {
    tr: 'PET filme baskı, toz serpme, fırın, presle kumaşa transfer. Kumaş rengi fark etmez.',
    en: 'Print to PET film, powder, oven, then press onto fabric. Fabric colour does not matter.',
  },
  'textile-tx': {
    tr: 'Transfer kâğıdına süblimasyon baskısı; boya kalenderde polyester lifin içine geçer.',
    en: 'Sublimation print to transfer paper; the dye moves into polyester fibre in a calender.',
  },
  'eco-solvent': {
    tr: 'Rulo malzemeye eko solvent baskı: tabela folyosu, branda, araç giydirme.',
    en: 'Eco-solvent printing onto roll media: signage vinyl, banner, vehicle graphics.',
  },
  label: {
    tr: 'Basar, laminasyon yapar, keser, artığı soyar, sarar: etiket için tek makine.',
    en: 'Prints, laminates, cuts, strips waste and winds: a label line in one machine.',
  },
  specialty: {
    tr: 'Silindirik şişe ve 3D doku için özel baskı makineleri.',
    en: 'Specialty printers for cylindrical bottles and 3D texture.',
  },
  'dtf-accessory': {
    tr: 'DTF hattının yanındaki ekipman: toz serpme, ısı presi, duman filtresi, kesim.',
    en: 'Equipment beside a DTF line: powder shaker, heat press, fume filter, cutter.',
  },
  'cutting-table': {
    tr: 'Basılı veya boş malzemeyi kontur, oluk ve freze hattı boyunca kesen vakumlu masa.',
    en: 'A vacuum table that cuts printed or blank material along contour, crease and routing lines.',
  },
};

/** Short names for narrow headers (the sector matrix). */
export const FAMILY_SHORT: Record<string, Record<Locale, string>> = {
  'uv-flatbed': { tr: 'UV Düz Tabla', en: 'UV Flatbed' },
  'uv-hybrid': { tr: 'UV Hibrit', en: 'UV Hybrid' },
  'uv-roll': { tr: 'UV Rulo', en: 'UV Roll' },
  'uv-dtf': { tr: 'UV DTF', en: 'UV DTF' },
  dtf: { tr: 'DTF', en: 'DTF' },
  'textile-tx': { tr: 'Süblimasyon', en: 'Sublimation' },
  'eco-solvent': { tr: 'Eko Solvent', en: 'Eco-Solvent' },
  label: { tr: 'Etiket', en: 'Label' },
  specialty: { tr: 'Özel', en: 'Specialty' },
  'dtf-accessory': { tr: 'DTF Yan Ekipman', en: 'DTF Accessories' },
  'cutting-table': { tr: 'Kesim', en: 'Cutting' },
};
