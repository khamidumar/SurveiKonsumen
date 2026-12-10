/**
 * Samakan teks soal di database dengan backend/db/lib/instrument-60.js (kode, jenis, urutan,
 * dan opsi tidak diubah). Memakai jalur yang sama dengan admin (`updateQuestion`): soal yang
 * sudah berjawaban mendapat versi baru, selainnya diperbarui di tempat.
 *
 * Tanpa flag hanya mencetak daftar perubahan (dry run). Tulis ke database dengan `--yes`.
 * Hanya untuk database dev/tes aplikasi ini.
 * Jalankan: node backend/db/apply-instrument-text.js [--yes]
 */
import './lib/cli-env.js';

import { requireDatabaseUrl } from './lib/cli-env.js';
import { assertResettableDatabase } from './lib/guard.js';
import { INSTRUMENT_QUESTIONS } from './lib/instrument-60.js';

const apply = process.argv.includes('--yes');

try {
  const url = requireDatabaseUrl();
  const name = assertResettableDatabase(url);
  const { listQuestions, updateQuestion } = await import('../src/services/question.service.js');
  const { closePool } = await import('../src/db/pool.js');

  const wanted = new Map(INSTRUMENT_QUESTIONS.map((q) => [q.code, q.text]));
  const { questions } = await listQuestions();
  const changes = questions.filter((q) => wanted.has(q.code) && wanted.get(q.code) !== q.text);

  console.log(`[instrumen:teks] database "${name}": ${changes.length} soal berbeda dari berkas.`);
  for (const q of changes) {
    console.log(`\n${q.code} (versi ${q.version}, ${q.answerCount} jawaban)`);
    console.log(`  lama: ${q.text}`);
    console.log(`  baru: ${wanted.get(q.code)}`);
  }

  if (!apply) {
    console.log('\nDry run, tidak ada yang ditulis. Tambahkan --yes untuk menerapkan.');
  } else {
    const admin = { email: process.env.ADMIN_EMAIL ?? 'system' };
    let versioned = 0;
    for (const q of changes) {
      const result = await updateQuestion(admin, q.id, { ...q, text: wanted.get(q.code) });
      if (result.versioned) versioned += 1;
    }
    console.log(
      `\nSelesai: ${changes.length} soal diperbarui (${versioned} membuat versi baru karena sudah berjawaban).`,
    );
  }
  await closePool?.();
} catch (error) {
  console.error(`[instrumen:teks] ${error.message}`);
  process.exitCode = 1;
}
