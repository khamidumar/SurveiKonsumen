import { PRODUCT_CRITERIA_LABEL } from '@survei/shared/constants.js';
import { TENDENCY_LABEL } from '@survei/shared/profile/config.js';

import { box, headerRow } from './excel-style.js';
import { numberCell, textCell } from './sanitize.js';

/**
 * Sheet `Daftar_Responden` di rangkuman menu "Data & Ekspor": satu baris per responden yang
 * cocok dengan filter, kolom sama dengan daftar di menu Responden. Memuat nama (keputusan
 * pemilik), tanpa tanggal lahir. Header di baris 1 agar bisa disaring.
 */
const HEADERS = [
  'No',
  'ID',
  'Nama',
  'Usia',
  'Status',
  'Kecenderungan belanja',
  'Kecenderungan tertinggi',
  'Kecenderungan terendah',
  'Kriteria dominan dibeli',
];
const WIDTHS = [6, 11, 28, 7, 16, 34, 34, 34, 26];

const scoreText = (entry) =>
  entry ? `${TENDENCY_LABEL[entry.code]} (${String(entry.score).replace('.', ',')})` : '-';

export function addRespondentList(workbook, respondents, statusLabel) {
  const sheet = workbook.addWorksheet('Daftar_Responden', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  sheet.columns = WIDTHS.map((width) => ({ width }));
  sheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: '1:1',
  };
  headerRow(sheet.addRow(HEADERS), HEADERS.length);
  for (const [i, r] of respondents.entries()) {
    const row = sheet.addRow([
      i + 1,
      textCell(r.idResponden),
      textCell(r.nama),
      numberCell(r.usia),
      textCell(statusLabel[r.status] ?? r.status),
      textCell(r.typeLabel),
      scoreText(r.tertinggi),
      scoreText(r.terendah),
      // Tanda '-' ditulis langsung: lewat textCell ia dianggap awalan formula.
      r.kriteriaDominan
        ? textCell(PRODUCT_CRITERIA_LABEL[r.kriteriaDominan] ?? r.kriteriaDominan)
        : '-',
    ]);
    for (let c = 1; c <= HEADERS.length; c += 1) {
      Object.assign(row.getCell(c), {
        border: box,
        alignment: { vertical: 'top', wrapText: true },
      });
    }
  }
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: HEADERS.length } };
}
