import { randomBytes } from 'node:crypto';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { getEnv } from '../../config/env.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 1200;
/** Semua unggahan disimpan ulang dalam format ini; `jpg`/`png` tetap dikenali untuk file lama. */
export const STORED_EXT = 'webp';
const SAFE_NAME = /^[a-f0-9]+\.(jpg|png|webp)$/;

/** Jenis gambar dari magic bytes (bukan ekstensi/MIME kiriman klien). */
export function detectImageMime(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buffer.length >= 8 && png.every((b, i) => buffer[i] === b)) return 'image/png';
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function validateImageBuffer(buffer) {
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, error: { code: 'TOO_LARGE', message: 'Ukuran file melebihi 2 MB.' } };
  }
  const mime = detectImageMime(buffer);
  if (!mime) {
    return {
      ok: false,
      error: {
        code: 'INVALID_TYPE',
        message: 'File bukan gambar jpg/png/webp yang valid (magic bytes tidak cocok).',
      },
    };
  }
  return { ok: true, value: { buffer, mime } };
}

/** Disimpan sebagai WebP, sisi terpanjang ≤ 1200 px, metadata dibuang, transparansi tetap. */
export async function normalizeImage(buffer) {
  return (
    sharp(buffer, { failOn: 'error' })
      // Putar dulu sesuai EXIF: batas ukuran harus berlaku pada gambar yang sudah tegak.
      .rotate()
      .resize({
        width: MAX_IMAGE_SIDE,
        height: MAX_IMAGE_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      // smartSubsample menjaga tulisan berwarna pada gambar soal tetap tajam.
      .webp({ quality: 82, smartSubsample: true })
      .toBuffer()
  );
}

export function uploadsDir() {
  return getEnv().UPLOAD_DIR;
}

export function randomImageFilename(ext) {
  return `${randomBytes(16).toString('hex')}.${ext}`;
}

/** Path absolut di dalam folder upload, atau null bila nama tidak aman. */
export function resolveUploadPath(name) {
  const base = path.basename(String(name));
  if (base !== name || !SAFE_NAME.test(base)) return null;
  const dir = path.resolve(uploadsDir());
  const resolved = path.resolve(dir, base);
  return resolved.startsWith(dir + path.sep) ? resolved : null;
}

export async function saveImageToUploads(buffer, filename) {
  const filePath = resolveUploadPath(filename);
  if (!filePath) throw new Error('Nama file tidak aman.');
  await mkdir(uploadsDir(), { recursive: true });
  await writeFile(filePath, buffer);
  return { publicUrl: `/uploads/${filename}`, filePath };
}

/** true bila `publicUrl` (`/uploads/x.webp`) masih punya file di folder upload. */
export async function uploadFileExists(publicUrl) {
  const file = path.resolve(uploadsDir(), path.basename(publicUrl));
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

/** Hapus file upload (`/uploads/x.jpg` atau path absolut). Tidak pernah keluar folder upload. */
export async function deleteUploadFile(publicOrFilePath) {
  const dir = path.resolve(uploadsDir());
  const resolved = publicOrFilePath.startsWith('/uploads/')
    ? path.resolve(dir, path.basename(publicOrFilePath))
    : path.resolve(publicOrFilePath);
  if (!resolved.startsWith(dir + path.sep)) return;
  // File jpg/png lama bisa punya varian WebP buatan `pnpm uploads:optimize`.
  const variant = resolved.replace(/\.(jpg|png)$/, '.webp');
  await Promise.all([...new Set([resolved, variant])].map(unlinkIfExists));
}

async function unlinkIfExists(file) {
  try {
    await unlink(file);
  } catch {
    // file sudah tidak ada
  }
}

export async function processAndStoreImage(input) {
  const validated = validateImageBuffer(input);
  if (!validated.ok) return validated;
  try {
    const normalized = await normalizeImage(validated.value.buffer);
    if (normalized.byteLength > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: {
          code: 'TOO_LARGE',
          message: 'Ukuran gambar setelah normalisasi masih melebihi 2 MB.',
        },
      };
    }
    const stored = await saveImageToUploads(normalized, randomImageFilename(STORED_EXT));
    return { ok: true, ...stored };
  } catch {
    return { ok: false, error: { code: 'INVALID_IMAGE', message: 'Gambar tidak dapat diproses.' } };
  }
}
