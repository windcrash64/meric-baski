/**
 * Content collections.
 *
 * Astro 6 deleted the legacy `src/content/config.ts` behaviour entirely: this
 * file must be `src/content.config.ts` and every collection must declare a
 * `loader`. There is no implicit "folders are collections" any more.
 *
 * Machines are not a collection any more: they are read from `catalogue/` by
 * `src/lib/catalogue.ts`. What stays here is editorial content: the six
 * sector pages and the insights articles.
 *
 * The i18n guarantee lives here. `z.object({tr, en})` on every human-facing
 * block means a missing translation is a BUILD ERROR, not a page that silently
 * ships Turkish under /en/.
 */

import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/* --- primitives ------------------------------------------------------------ */

/** Every human-facing string. Add a locale here and the build tells you what to translate. */
const i18nString = z.object({ tr: z.string(), en: z.string() });

const mediaRef = z.object({
  src: z.string(),
  alt: i18nString,
  caption: i18nString.optional(),
  kind: z.enum(['machine', 'application', 'detail', 'diagram']).default('machine'),
});

const faq = z.array(z.object({ q: z.string(), a: z.string() }));

/* --- applications ------------------------------------------------------------ */

const applications = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/applications' }),
  schema: z.object({
    key: z.enum(['signage', 'packaging', 'interior', 'industrial', 'textile', 'vehicle']),
    order: z.number(),
    accent: z.enum(['cyan', 'magenta', 'yellow']).default('cyan'),
    hero: mediaRef,
    gallery: z.array(mediaRef).default([]),
    /** Catalogue family ids (catalogue/families.json) that do this work. Checked at build. */
    families: z.array(z.string()).min(1),
    substrates: z.array(z.string()).default([]),
    i18n: z.object({
      tr: applicationProse(),
      en: applicationProse(),
    }),
  }),
});

function applicationProse() {
  return z.object({
    name: z.string(),
    /** An action phrase, not a noun: "Şehirde görün". */
    kicker: z.string(),
    intro: z.string(),
    jobs: z.array(z.string()).min(3),
    faq: faq.min(2),
  });
}

/* --- insights ---------------------------------------------------------------- */

const insights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/insights' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    locale: z.enum(['tr', 'en']),
    /** Ties the TR and EN version of one article together for hreflang. */
    translationKey: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    hero: mediaRef.optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { applications, insights };
