/**
 * Colour channels read from a catalogue's colour line, for the swatches on the
 * inks page. The lines are the makers' own shorthand ("CMYKLcLm+W / CMYK + W",
 * "C/M/Y/K/Lc/Lm/W/Varnish, FM/FG/FY/FO optional"); options separated by "/"
 * are merged, so the swatches show every channel the catalogue offers.
 *
 * When a line cannot be read with confidence ("NEW 8 Colors Printing") this
 * returns null and the page shows the text alone. A swatch is never guessed.
 */

export interface Channel {
  code: string;
  colour: string;
  tr: string;
  en: string;
}

const CHANNELS: Record<string, Omit<Channel, 'code'>> = {
  C: { colour: '#00aeef', tr: 'Camgöbeği', en: 'Cyan' },
  M: { colour: '#ec008c', tr: 'Eflatun', en: 'Magenta' },
  Y: { colour: '#fff200', tr: 'Sarı', en: 'Yellow' },
  K: { colour: '#1d1d1b', tr: 'Siyah', en: 'Black' },
  Lc: { colour: '#8fd6f4', tr: 'Açık camgöbeği', en: 'Light cyan' },
  Lm: { colour: '#f6a6cf', tr: 'Açık eflatun', en: 'Light magenta' },
  Lk: { colour: '#6f6f6e', tr: 'Açık siyah', en: 'Light black' },
  LLk: { colour: '#b1b1b0', tr: 'Çok açık siyah', en: 'Light light black' },
  W: { colour: '#ffffff', tr: 'Beyaz', en: 'White' },
  V: { colour: 'varnish', tr: 'Vernik', en: 'Varnish' },
  R: { colour: '#e2231a', tr: 'Kırmızı', en: 'Red' },
  G: { colour: '#00a651', tr: 'Yeşil', en: 'Green' },
  B: { colour: '#2e3192', tr: 'Mavi', en: 'Blue' },
  O: { colour: '#f7941d', tr: 'Turuncu', en: 'Orange' },
  Fy: { colour: '#e8ff1a', tr: 'Floresan sarı', en: 'Fluorescent yellow' },
  Fm: { colour: '#ff3fa4', tr: 'Floresan eflatun', en: 'Fluorescent magenta' },
  Fo: { colour: '#ff7a1a', tr: 'Floresan turuncu', en: 'Fluorescent orange' },
  Fg: { colour: '#3cff6e', tr: 'Floresan yeşil', en: 'Fluorescent green' },
};

const ORDER = Object.keys(CHANNELS);

/* Spellings in the catalogues → the codes above. */
const ALIAS: Record<string, string> = {
  LC: 'Lc', LM: 'Lm', LK: 'Lk', LLK: 'LLk', FY: 'Fy', FM: 'Fm', FO: 'Fo', FG: 'Fg',
  Re: 'R', Or: 'O', Gr: 'G', Bl: 'B',
};

const TOKEN = /LLK|LLk|Lk|LK|Lc|LC|Lm|LM|Fy|FY|Fm|FM|Fo|FO|Fg|FG|Re|Or|Gr|Bl|[CMYKWVRGBO]/g;
const RUN = /^(?:LLK|LLk|Lk|LK|Lc|LC|Lm|LM|Fy|FY|Fm|FM|Fo|FO|Fg|FG|[CMYKWVRGBO])+$/;

export function inkChannels(raw: string | null | undefined): Channel[] | null {
  if (!raw) return null;
  const s = raw
    .replace(/^UV:\s*/i, '')
    .replace(/light\s+cyan/gi, ' Lc ')
    .replace(/light\s+magenta/gi, ' Lm ')
    .replace(/\bcyan\b/gi, ' C ').replace(/\bmagenta\b/gi, ' M ')
    .replace(/\byellow\b/gi, ' Y ').replace(/\bblack\b/gi, ' K ')
    .replace(/\bwhite\b/gi, ' W ')
    .replace(/varnish/gi, ' V ')
    .replace(/\bcolou?r\b/gi, ' CMYK ')
    .replace(/\(\d+\s*(?:H|heads?)\)|\d+\s*heads?/gi, ' ')
    // A word of four letters or more is prose ("optional", "Coating") unless
    // it is channel codes run together ("CMYKLcLmLkLLK", "RGBO").
    .replace(/[A-Za-z]{4,}/g, (w) => (RUN.test(w) ? w : ' '));
  const found = new Set<string>();
  for (const m of s.matchAll(TOKEN)) found.add(ALIAS[m[0]] ?? m[0]);
  if (!['C', 'M', 'Y', 'K'].every((c) => found.has(c))) return null;
  return ORDER.filter((c) => found.has(c)).map((code) => ({ code, ...CHANNELS[code] }));
}
