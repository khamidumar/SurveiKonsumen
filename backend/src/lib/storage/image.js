import { randomBytes } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { getEnv } from '../../config/env.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 1200;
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

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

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
  return { ok: true, value: { buffer, mime, ext: EXT[mime] } };
}

/** Sisi terpanjang ≤ 1200 px, format dipertahankan, metadata dibuang. */
export async function normalizeImage(buffer, mime) {
  const meta = await sharp(buffer, { failOn: 'error' }).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  let pipeline = sharp(buffer, { failOn: 'error' }).rotate();
  if (Math.max(width, height) > MAX_IMAGE_SIDE) {
    pipeline = pipeline.resize(
      width >= height
        ? { width: MAX_IMAGE_SIDE, withoutEnlargement: true }
        : { height: MAX_IMAGE_SIDE, withoutEnlargement: true },
    );
  }
  if (mime === 'image/jpeg') return pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
  if (mime === 'image/png') return pipeline.png({ compressionLevel: 9 }).toBuffer();
  return pipeline.webp({ quality: 85 }).toBuffer();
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

/** Hapus file upload (`/uploads/x.jpg` atau path absolut). Tidak pernah keluar folder upload. */
export async function deleteUploadFile(publicOrFilePath) {
  const dir = path.resolve(uploadsDir());
  const resolved = publicOrFilePath.startsWith('/uploads/')
    ? path.resolve(dir, path.basename(publicOrFilePath))
    : path.resolve(publicOrFilePath);
  if (!resolved.startsWith(dir + path.sep)) return;
  try {
    await unlink(resolved);
  } catch {
    // file sudah tidak ada
  }
}

export async function processAndStoreImage(input) {
  const validated = validateImageBuffer(input);
  if (!validated.ok) return validated;
  try {
    const normalized = await normalizeImage(validated.value.buffer, validated.value.mime);
    if (normalized.byteLength > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: {
          code: 'TOO_LARGE',
          message: 'Ukuran gambar setelah normalisasi masih melebihi 2 MB.',
        },
      };
    }
    const stored = await saveImageToUploads(normalized, randomImageFilename(validated.value.ext));
    return { ok: true, ...stored };
  } catch {
    return { ok: false, error: { code: 'INVALID_IMAGE', message: 'Gambar tidak dapat diproses.' } };
  }
}
