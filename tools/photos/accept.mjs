// @ts-nocheck — standalone Node script.
/** Accept reviewed redos: tools/photos/out/<id>.png → catalogue/studio/<id>.jpg */
import sharp from 'sharp';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..');
for (const id of process.argv.slice(2)) {
  await sharp(path.join(ROOT, 'tools/photos/out', `${id}.png`)).jpeg({ quality: 90, mozjpeg: true })
    .toFile(path.join(ROOT, 'catalogue/studio', `${id}.jpg`));
  console.log('accepted', id);
}
