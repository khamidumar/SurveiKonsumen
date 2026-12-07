/** Sisipkan satu event perilaku. `meta` ditulis sebagai JSONB. */
export async function insertEvent(db, respondentId, event) {
  await db.query(
    `INSERT INTO behavior_events (respondent_id, type, product_id, qty, duration_ms, meta, client_ts)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
    [
      respondentId,
      event.type,
      event.productId ?? null,
      event.qty ?? null,
      event.durationMs ?? null,
      event.meta === undefined ? null : JSON.stringify(event.meta),
      event.clientTs ?? new Date(),
    ],
  );
}

export async function listByRespondent(db, respondentId) {
  const { rows } = await db.query(
    `SELECT id, type, product_id, qty, duration_ms, meta, client_ts, server_ts
       FROM behavior_events WHERE respondent_id = $1 ORDER BY id`,
    [respondentId],
  );
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    productId: r.product_id,
    qty: r.qty,
    durationMs: r.duration_ms,
    meta: r.meta,
    clientTs: r.client_ts,
    serverTs: r.server_ts,
  }));
}

/**
 * Sisipkan batch event dalam satu INSERT, urutan batch dipertahankan (`WITH ORDINALITY`)
 * sehingga `id` mengikuti urutan kejadian di klien.
 */
export async function insertEvents(db, respondentId, events) {
  if (events.length === 0) return;
  await db.query(
    `INSERT INTO behavior_events (respondent_id, type, product_id, qty, duration_ms, meta, client_ts)
     SELECT $1, (e->>'type')::event_type, (e->>'productId')::uuid, (e->>'qty')::int,
            (e->>'durationMs')::int, NULLIF(e->'meta', 'null'::jsonb), (e->>'clientTs')::timestamptz
       FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS t(e, ord)
      ORDER BY ord`,
    [respondentId, JSON.stringify(events)],
  );
}
