import { describe, expect, it, vi } from 'vitest';

import { withTransaction } from '../../db/transaction.js';
import { q } from '../helpers/db.js';

describe('withTransaction', () => {
  it('ROLLBACK saat fungsi melempar error', async () => {
    await expect(
      withTransaction(async (client) => {
        await client.query(
          `INSERT INTO audit_logs (actor, action) VALUES ('tx-test', 'ROLLBACK_ME')`,
        );
        throw new Error('gagal');
      }),
    ).rejects.toThrow('gagal');
    const { rows } = await q(
      `SELECT count(*)::int AS n FROM audit_logs WHERE action = 'ROLLBACK_ME'`,
    );
    expect(rows[0].n).toBe(0);
  });

  it('COMMIT dan mengembalikan hasil bila sukses', async () => {
    const id = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO audit_logs (actor, action) VALUES ('tx-test', 'COMMIT_ME') RETURNING id`,
      );
      return rows[0].id;
    });
    const { rows } = await q('SELECT action FROM audit_logs WHERE id = $1', [id]);
    expect(rows[0].action).toBe('COMMIT_ME');
    await q('DELETE FROM audit_logs WHERE id = $1', [id]);
  });

  it('mengulang deadlock (40P01) maksimal 3 kali lalu berhasil', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('deadlock'), { code: '40P01' }))
      .mockRejectedValueOnce(Object.assign(new Error('serialization'), { code: '40001' }))
      .mockResolvedValueOnce('ok');
    await expect(withTransaction(fn)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('berhenti setelah 3 percobaan deadlock', async () => {
    const fn = vi.fn().mockRejectedValue(Object.assign(new Error('deadlock'), { code: '40P01' }));
    await expect(withTransaction(fn)).rejects.toThrow('deadlock');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('error lain tidak diulang', async () => {
    const fn = vi.fn().mockRejectedValue(Object.assign(new Error('unik'), { code: '23505' }));
    await expect(withTransaction(fn)).rejects.toThrow('unik');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('koneksi selalu dilepas: 50 transaksi gagal tidak menghabiskan pool', async () => {
    for (let i = 0; i < 50; i += 1) {
      await withTransaction(async () => {
        throw new Error('x');
      }).catch(() => {});
    }
    const { rows } = await q('SELECT 1 AS ok');
    expect(rows[0].ok).toBe(1);
  });
});
