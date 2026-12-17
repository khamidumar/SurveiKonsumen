import { Readable } from 'node:stream';

import ExcelJS from 'exceljs';

/** Header dinormalisasi: huruf kecil, spasi → `_`. */
function normalizeHeader(h) {
  return String(h ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

/**
 * Nilai sel → string. Formula/rich text/hyperlink dibaca sebagai data (hasil/teks),
 * tidak pernah dievaluasi.
 */
export function cellToString(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if (value.result !== undefined && value.result !== null) return cellToString(value.result);
    if (typeof value.text === 'string') return value.text.trim();
    if (Array.isArray(value.richText)) {
      return value.richText
        .map((r) => r.text ?? '')
        .join('')
        .trim();
    }
    return '';
  }
  return String(value).trim();
}

function extensionOf(filename) {
  const lower = String(filename).toLowerCase();
  const idx = lower.lastIndexOf('.');
  return idx >= 0 ? lower.slice(idx) : '';
}

/** Excel dengan lokal Indonesia menyimpan CSV dengan `;`. Ditentukan dari baris header. */
function csvDelimiter(buffer) {
  const header = buffer.toString('utf8').trimStart().split(/\r?\n/, 1)[0];
  return header.split(';').length > header.split(',').length ? ';' : ',';
}

async function loadWorkbook(buffer, ext) {
  const workbook = new ExcelJS.Workbook();
  if (ext === '.csv') {
    // `map` identitas: tanpa ini exceljs menebak tipe dan "001" menjadi 1.
    await workbook.csv.read(Readable.from([buffer]), {
      map: (value) => value,
      parserOptions: { delimiter: csvDelimiter(buffer) },
    });
  } else await workbook.xlsx.load(buffer);
  return workbook;
}

/**
 * Baca sheet pertama file .xlsx/.csv. Baris header = baris pertama yang tidak kosong.
 * Hasil: `{ ok: true, headers, rows }` (setiap row punya `__rowNumber`) atau `{ ok: false, message }`.
 */
export async function parseImportFile(buffer, filename, { maxBytes, maxRows }) {
  const allowed = ['.xlsx', '.csv'];
  const ext = extensionOf(filename);
  if (!allowed.includes(ext)) {
    return { ok: false, message: `Format file tidak didukung. Gunakan ${allowed.join(' atau ')}.` };
  }
  if (buffer.byteLength > maxBytes) {
    return {
      ok: false,
      message: `Ukuran file melebihi batas ${Math.round(maxBytes / (1024 * 1024))} MB.`,
    };
  }

  let workbook;
  try {
    workbook = await loadWorkbook(buffer, ext);
  } catch {
    return { ok: false, message: 'File tidak bisa dibaca. Pastikan format .xlsx/.csv valid.' };
  }
  const worksheet = workbook.worksheets[0];
  if (!worksheet) return { ok: false, message: 'File tidak memiliki sheet data.' };

  let headerRowNumber = -1;
  let headers = [];
  worksheet.eachRow((row, rowNumber) => {
    if (headerRowNumber !== -1) return;
    const cells = row.values.slice(1).map(cellToString);
    if (cells.some((c) => c !== '')) {
      headerRowNumber = rowNumber;
      headers = cells.map(normalizeHeader);
    }
  });
  if (headerRowNumber === -1) {
    return { ok: false, message: 'Header kolom tidak ditemukan pada sheet pertama.' };
  }
  while (headers.length > 0 && headers[headers.length - 1] === '') headers.pop();

  const rows = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRowNumber) return;
    const cells = row.values.slice(1);
    const record = {};
    let hasAny = false;
    headers.forEach((key, i) => {
      if (!key) return;
      const raw = cellToString(cells[i]);
      record[key] = raw;
      if (raw !== '') hasAny = true;
    });
    if (hasAny) {
      record.__rowNumber = String(rowNumber);
      rows.push(record);
    }
  });

  if (rows.length > maxRows) {
    return {
      ok: false,
      message: `Jumlah baris data (${rows.length}) melebihi batas ${maxRows} baris.`,
    };
  }
  return { ok: true, headers, rows };
}

/** Kolom wajib yang tidak ada di header. */
export function missingHeaders(headers, required) {
  const set = new Set(headers);
  return required.filter((h) => !set.has(h));
}
