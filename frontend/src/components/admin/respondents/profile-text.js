import { TENDENCY_LABEL } from '@survei/shared/profile/config.js';

/** Baris "Dasar penilaian" di kartu profil: asal tipe dalam bahasa awam. */
export function basisText({ type, consistency, choicePattern }) {
  const { counts, answered, topCodes } = choicePattern;
  const mixed = type.kind === 'MIXED';
  if (mixed && consistency !== 'CAMPURAN') {
    return 'Dasar penilaian: skor kedua tipe ini hampir sama.';
  }
  if (!consistency) return 'Dasar penilaian: soal skala.';

  const names = (codes) => codes.map((c) => TENDENCY_LABEL[c]).join(' dan ');
  const share = (code) => `${counts[code]} dari ${answered} soal pilihan`;
  if (consistency === 'CAMPURAN') {
    const other = `${names(topCodes)} (${share(topCodes[0])})`;
    return mixed
      ? `Dasar penilaian: skor kedua tipe ini hampir sama. Soal pilihan ganda mengarah ke ${other}.`
      : `Dasar penilaian: soal pilihan ganda mengarah ke tipe lain dari soal skala, yaitu ${other}.`;
  }
  const [code] = type.codes;
  const ties = topCodes.filter((c) => c !== code);
  const tie = ties.length ? `, sama banyak dengan ${names(ties)}` : '';
  return `Dasar penilaian: soal skala dan soal pilihan ganda menunjukkan tipe yang sama (${share(code)}${tie}).`;
}
