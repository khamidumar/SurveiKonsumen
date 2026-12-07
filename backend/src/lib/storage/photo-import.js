import { copyFile, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  MAX_IMAGE_BYTES,
  normalizeImage,
  randomImageFilename,
  uploadsDir,
  validateImageBuffer,
} from './image.js';

export const MAX_PHOTO_IMPORT_FILES = 100;
export const STALE_TEMP_DIR_MS = 60 * 60 * 1000;
const SAFE_TEMP_NAME = /^[a-f0-9]+\.(jpg|png|webp)$/;

function tempBaseDir() {
  return path.resolve(uploadsDir(), '.tmp-import');
}

export function tempDirForToken(token) {
  const safe = String(token).replace(/[^a-f0-9]/gi, '');
  return path.join(tempBaseDir(), safe);
}

export function isSafeTempFileName(name) {
  return SAFE_TEMP_NAME.test(name);
}

/** Path file sementara milik token, atau null bila nama tidak aman. */
export function tempFilePath(token, name) {
  if (!isSafeTempFileName(name)) return null;
  return path.join(tempDirForToken(token), name);
}

export async function cleanupTempDir(token) {
  const resolved = path.resolve(tempDirForToken(token));
  if (!resolved.startsWith(tempBaseDir() + path.sep)) return;
  await rm(resolved, { recursive: true, force: true });
}

/** Validasi magic bytes, normalisasi, lalu simpan ke folder sementara token. */
export async function saveTempNormalizedImage(token, originalBuffer) {
  const validated = validateImageBuffer(originalBuffer);
  if (!validated.ok) return { error: validated.error.message };
  try {
    const normalized = await normalizeImage(validated.value.buffer, validated.value.mime);
    if (normalized.byteLength > MAX_IMAGE_BYTES) {
      return { error: 'Ukuran gambar setelah normalisasi masih melebihi 2 MB.' };
    }
    const tempFileName = randomImageFilename(validated.value.ext);
    const dir = tempDirForToken(token);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, tempFileName), normalized);
    return { tempFileName, ext: validated.value.ext };
  } catch {
    return { error: 'Gambar tidak dapat diproses.' };
  }
}

/** Salin file sementara ke folder upload dengan nama acak baru; hasil `/uploads/<nama>`. */
export async function promoteTempFile(token, tempFileName, ext) {
  const source = tempFilePath(token, tempFileName);
  if (!source) throw new Error('Nama file sementara tidak aman.');
  const finalName = randomImageFilename(ext);
  await mkdir(uploadsDir(), { recursive: true });
  await copyFile(source, path.join(path.resolve(uploadsDir()), finalName));
  return `/uploads/${finalName}`;
}

/** Nama file → kode produk (basename tanpa ekstensi terakhir, huruf kecil). */
export function normalizeKodeFromFilename(filename) {
  const base = path.basename(String(filename).replace(/\\/g, '/'));
  return base
    .replace(/\.[^.]+$/, '')
    .trim()
    .toLowerCase();
}

export async function cleanupStaleTempDirs(maxAgeMs = STALE_TEMP_DIR_MS) {
  let entries;
  try {
    entries = await readdir(tempBaseDir());
  } catch {
    return 0;
  }
  const now = Date.now();
  let removed = 0;
  for (const name of entries) {
    if (!/^[a-f0-9]+$/i.test(name)) continue;
    const full = path.join(tempBaseDir(), name);
    try {
      const st = await stat(full);
      if (now - (st.mtimeMs || st.birthtimeMs || 0) > maxAgeMs) {
        await rm(full, { recursive: true, force: true });
        removed += 1;
      }
    } catch {
      // abaikan kegagalan per folder
    }
  }
  return removed;
}
