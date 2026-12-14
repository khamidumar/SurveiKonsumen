/**
 * Nama file unduhan admin: mudah dibaca dan sah di Windows. Waktu WIB; jam ditulis dengan
 * titik karena `:` tidak boleh ada di nama file.
 */
import { formatWibDateTime } from '@survei/shared/time.js';

import { shortFilterLabel } from './export-filter-text.js';

const MAX_NAME_LENGTH = 60;

function wibDate(now) {
  const [year, month, day] = formatWibDateTime(now).slice(0, 10).split('-');
  return `${day}-${month}-${year}`;
}

const wibDateTime = (now) =>
  `${wibDate(now)} ${formatWibDateTime(now).slice(11, 16).replace(':', '.')}`;

/** Buang karakter terlarang dan kontrol, rapatkan spasi, potong, pangkas titik/spasi di ujung. */
function safeName(value) {
  const clean = String(value ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
  return Array.from(clean)
    .slice(0, MAX_NAME_LENGTH)
    .join('')
    .replace(/[. ]+$/, '');
}

export function respondentFilename({ idResponden, nama }, now = new Date()) {
  const name = safeName(nama);
  return `Rangkuman ${idResponden}${name ? ` - ${name}` : ''} (${wibDate(now)}).xlsx`;
}

export const dashboardFilename = (now = new Date()) =>
  `Rangkuman Dashboard (${wibDateTime(now)}).xlsx`;

/** Ekspor dari menu "Data & Ekspor": jenis, ringkasan filter, waktu. */
export const filteredFilename = (kind, filters, extension, now = new Date()) =>
  `${kind} - ${shortFilterLabel(filters)} (${wibDateTime(now)}).${extension}`;
