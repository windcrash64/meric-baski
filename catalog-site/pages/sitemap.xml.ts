import { publicPages } from '../public-pages';
import { SITE } from '../../src/config/site';

export function GET() {
  const urls = publicPages().map(p => '<url><loc>' + new URL(p.path, SITE.url).href + '</loc></url>');
  return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>', {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
