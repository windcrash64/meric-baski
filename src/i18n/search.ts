import type { Locale } from '../config/site';

/** Labels the search client needs at runtime, passed in as JSON. */
export function searchLabels(locale: Locale) {
  const tr = locale === 'tr';
  return {
    kinds: tr
      ? { machine: 'Makine', category: 'Makine grubu', application: 'Uygulama', ink: 'Mürekkep ve sarf', page: 'Sayfa' }
      : { machine: 'Machine', category: 'Machine group', application: 'Application', ink: 'Inks and supplies', page: 'Page' },
    count: tr ? 'sonuç' : 'results',
    none: tr
      ? 'Sonuç yok. Başka bir kelime deneyin ya da bize WhatsApp’tan yazın.'
      : 'No results. Try another word, or message us on WhatsApp.',
    loading: tr ? 'Aranıyor…' : 'Searching…',
    all: tr ? 'Tüm sonuçları gör' : 'See all results',
  };
}
