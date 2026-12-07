/**
 * Product URL resolution.
 *
 * Both the TR and EN routes derive a machine's URL from the same two facts —
 * its family and its id — so a category slug can only ever be written down
 * once, in i18n/routes.ts. Products come from catalogue/ (see lib/catalogue.ts).
 */

import type { Locale } from '../config/site';
import { familyLabel, type Product } from './catalogue';
import { FAMILY_ROUTE, path, ROUTES, type RouteKey } from '../i18n/routes';

function segment(key: RouteKey, locale: Locale): string {
  return ROUTES[key][locale];
}

export function machineFamilyRoute(family: string): RouteKey {
  const key = FAMILY_ROUTE[family as keyof typeof FAMILY_ROUTE];
  if (!key) throw new Error(`No route for catalogue family "${family}" — add it to FAMILY_ROUTE in i18n/routes.ts`);
  return key;
}

export function machineHref(p: Pick<Product, 'id' | 'family'>, locale: Locale): string {
  return path('machines', locale, [segment(machineFamilyRoute(p.family), locale), p.id]);
}

/** The per-locale extra segments a dynamic page hands to Base for hreflang. */
export function machineRouteExtra(p: Pick<Product, 'id' | 'family'>): Record<Locale, string[]> {
  const family = machineFamilyRoute(p.family);
  return {
    tr: [segment(family, 'tr'), p.id],
    en: [segment(family, 'en'), p.id],
  };
}

export function machineFamilyName(family: string, locale: Locale): string {
  return familyLabel(family, locale);
}
