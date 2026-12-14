/**
 * Gaya bersama semua ekspor Excel (rangkuman dan 8 sheet data): warna, garis, judul, A4.
 * Warna sama dengan rangkuman per responden yang sudah disetujui pemilik.
 */
export const BLUE = 'FF2F46C0';
export const TINT = 'FFEEF1FA';
export const INK = 'FF1E2533';
export const MUTED = 'FF4A5568';
export const LINE = 'FFC5CDD9';
export const WHITE = 'FFFFFFFF';
export const RUPIAH = '"Rp "#,##0';

export const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const thin = { style: 'thin', color: { argb: LINE } };
export const bottomLine = { bottom: thin };
export const box = { top: thin, left: thin, bottom: thin, right: thin };

/** Gaya sel judul kolom tabel: biru, tulisan putih tebal. */
export const HEADER_STYLE = {
  fill: fill(BLUE),
  font: { bold: true, color: { argb: WHITE } },
  alignment: { vertical: 'middle', wrapText: true },
  border: box,
};

export function style(row, columns, props) {
  for (let c = 1; c <= columns; c += 1) Object.assign(row.getCell(c), props);
}

export function headerRow(row, columns) {
  style(row, columns, HEADER_STYLE);
  row.height = 30;
  return row;
}

/** A4 siap cetak, lebar kolom tetap, nomor halaman di kaki. */
export function setup(sheet, widths, page) {
  sheet.columns = widths.map((width) => ({ width }));
  sheet.pageSetup = {
    paperSize: 9, // A4
    fitToPage: true,
    fitToWidth: 1,
    horizontalCentered: true,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
    ...page,
  };
  sheet.headerFooter.oddFooter = '&RHalaman &P dari &N';
}

/** Baris satu sel selebar tabel (judul, keterangan, catatan). */
export function wide(sheet, columns, value, { height, ...props } = {}) {
  const row = sheet.addRow([value]);
  sheet.mergeCells(row.number, 1, row.number, columns);
  Object.assign(row.getCell(1), props);
  if (height) row.height = height;
  return row;
}

export function banner(sheet, columns, title, subtitle) {
  const props = { fill: fill(BLUE), alignment: { vertical: 'middle', indent: 1, wrapText: true } };
  wide(sheet, columns, title, {
    ...props,
    font: { bold: true, size: 16, color: { argb: WHITE } },
    height: 30,
  });
  wide(sheet, columns, subtitle, { ...props, font: { color: { argb: WHITE } }, height: 20 });
}

export function section(sheet, columns, title) {
  sheet.addRow([]);
  const row = wide(sheet, columns, title, {
    font: { bold: true, size: 12, color: { argb: BLUE } },
  });
  style(row, columns, { border: { bottom: { style: 'medium', color: { argb: BLUE } } } });
}

export const NOTE_FONT = { italic: true, size: 9, color: { argb: MUTED } };
