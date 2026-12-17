/**
 * Membuat varian `<nama>.webp` untuk gambar jpg/png yang diunggah sebelum upload otomatis
 * disimpan sebagai WebP. File asli, database, dan snapshot katalog tidak disentuh.
 * Aman dijalankan berulang. Jalankan sekali di setiap server: `pnpm uploads:optimize`.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { uploadsDir, normalizeImage } from '../src/lib/storage/image.js';

const dir = uploadsDir();
const names = new Set(await readdir(dir));
let created = 0;
let skipped = 0;
let before = 0;
let after = 0;

for (const name of names) {
  if (!/^[a-f0-9]+\.(jpg|png)$/.test(name)) continue;
  const target = name.replace(/\.(jpg|png)$/, '.webp');
  if (names.has(target)) {
    skipped += 1;
    continue;
  }
  try {
    const original = await readFile(path.join(dir, name));
    const webp = await normalizeImage(original);
    if (webp.byteLength >= original.byteLength) {
      skipped += 1;
      continue;
    }
    await writeFile(path.join(dir, target), webp, { flag: 'wx' });
    created += 1;
    before += original.byteLength;
    after += webp.byteLength;
  } catch (error) {
    console.error(`[uploads] ${name} gagal: ${error.message}`);
    process.exitCode = 1;
  }
}

const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;
console.log(
  `[uploads] ${created} varian dibuat (${mb(before)} -> ${mb(after)}), ${skipped} dilewati.`,
);
