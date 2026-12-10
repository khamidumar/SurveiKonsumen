import { CHOICE_TAGS, PRIORITY_QUESTIONS, VARIABLES } from '@survei/shared/profile/config.js';
import { describe, expect, it } from 'vitest';

import { INSTRUMENT_QUESTIONS } from '../../../db/lib/instrument-60.js';

const byCode = new Map(INSTRUMENT_QUESTIONS.map((question) => [question.code, question]));

describe('konfigurasi profil cocok dengan instrumen 60 soal', () => {
  it('setiap kode di konfigurasi ada di instrumen dengan jenis yang benar', () => {
    for (const variable of VARIABLES) {
      for (const code of variable.likert) {
        expect(byCode.get(code)?.type, code).toBe('LIKERT');
      }
      expect(byCode.get(variable.choice)?.type, variable.choice).toBe('CHOICE');
    }
  });

  it('seluruh 60 soal instrumen terpetakan tepat satu kali', () => {
    const mapped = VARIABLES.flatMap((v) => [...v.likert, v.choice]);
    expect([...mapped].sort()).toEqual([...byCode.keys()].sort());
  });

  it('soal bertag punya opsi A-E dan opsi F sebagai "lain"; soal prioritas juga pilihan ganda', () => {
    for (const code of Object.keys(CHOICE_TAGS)) {
      const question = byCode.get(code);
      expect(question.options, code).toHaveLength(6);
      expect(question.otherOption, code).toBe(6);
    }
    for (const code of PRIORITY_QUESTIONS) expect(byCode.get(code)?.type, code).toBe('CHOICE');
  });

  it('kode variabel sama dengan awalan kode soalnya, kecuali V07_1 yang dipindah ke V06', () => {
    const moved = { V07_1: 'V06' };
    for (const variable of VARIABLES) {
      for (const code of [...variable.likert, variable.choice]) {
        const owner = moved[code] ?? code.split('_')[0];
        expect(owner, code).toBe(variable.code);
      }
    }
  });
});
