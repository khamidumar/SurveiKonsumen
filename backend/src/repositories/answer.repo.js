export async function countByRespondent(db, respondentId) {
  const { rows } = await db.query(
    'SELECT count(*)::int AS n FROM answers WHERE respondent_id = $1',
    [respondentId],
  );
  return rows[0].n;
}

/** Map questionId -> `{ value, otherText }` jawaban milik responden. */
export async function mapByRespondent(db, respondentId) {
  const { rows } = await db.query(
    'SELECT question_id, value, other_text FROM answers WHERE respondent_id = $1',
    [respondentId],
  );
  return new Map(rows.map((r) => [r.question_id, { value: r.value, otherText: r.other_text }]));
}

/** Autosave idempoten: satu baris per (responden, soal), snapshot teks diperbarui. */
export async function upsertAnswer(
  db,
  { respondentId, questionId, value, otherText = null, questionTextSnap },
) {
  const { rows } = await db.query(
    `INSERT INTO answers (respondent_id, question_id, value, other_text, question_text_snap)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (respondent_id, question_id)
     DO UPDATE SET value = EXCLUDED.value, other_text = EXCLUDED.other_text,
                   question_text_snap = EXCLUDED.question_text_snap
     RETURNING question_id, value, other_text, updated_at`,
    [respondentId, questionId, value, otherText, questionTextSnap],
  );
  const r = rows[0];
  return {
    questionId: r.question_id,
    value: r.value,
    otherText: r.other_text,
    updatedAt: r.updated_at,
  };
}
