export async function countByRespondent(db, respondentId) {
  const { rows } = await db.query(
    'SELECT count(*)::int AS n FROM answers WHERE respondent_id = $1',
    [respondentId],
  );
  return rows[0].n;
}

/** Map questionId -> nilai jawaban milik responden. */
export async function mapByRespondent(db, respondentId) {
  const { rows } = await db.query(
    'SELECT question_id, value FROM answers WHERE respondent_id = $1',
    [respondentId],
  );
  return new Map(rows.map((r) => [r.question_id, r.value]));
}

/** Autosave idempoten: satu baris per (responden, soal), snapshot teks diperbarui. */
export async function upsertAnswer(db, { respondentId, questionId, value, questionTextSnap }) {
  const { rows } = await db.query(
    `INSERT INTO answers (respondent_id, question_id, value, question_text_snap)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (respondent_id, question_id)
     DO UPDATE SET value = EXCLUDED.value, question_text_snap = EXCLUDED.question_text_snap
     RETURNING question_id, value, updated_at`,
    [respondentId, questionId, value, questionTextSnap],
  );
  const r = rows[0];
  return { questionId: r.question_id, value: r.value, updatedAt: r.updated_at };
}
