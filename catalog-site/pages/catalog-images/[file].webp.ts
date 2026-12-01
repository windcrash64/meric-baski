import type { APIRoute, GetStaticPaths } from 'astro';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import brochure from '../../../maven-update/catalog/catalog.json';

const filenames = new Set(brochure.products.flatMap(({ image }) => image ? [basename(image)] : []));
const imageDirectory = resolve('maven-update', 'catalog', 'images');

export const getStaticPaths: GetStaticPaths = () =>
  [...filenames].map((filename) => ({ params: { file: basename(filename, '.webp') } }));

export const GET: APIRoute = async ({ params }) => {
  const filename = `${params.file}.webp`;
  if (!filenames.has(filename)) return new Response(null, { status: 404 });

  const image = new Uint8Array(await readFile(resolve(imageDirectory, filename)));
  return new Response(image, { headers: { 'Content-Type': 'image/webp' } });
};
