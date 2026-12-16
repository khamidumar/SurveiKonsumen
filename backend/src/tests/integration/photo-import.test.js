import { mkdir, readdir, stat, utimes, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { getEnv } from '../../config/env.js';
import { resetImportTokenStoreForTest } from '../../lib/excel/import-token.js';
import {
  cleanupStaleTempDirs,
  normalizeKodeFromFilename,
  tempDirForToken,
} from '../../lib/storage/photo-import.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { insertRespondent, q } from '../helpers/db.js';
import {
  deleteProductsByPrefix,
  findProductByKode,
  insertProduct,
  pngBuffer,
} from '../helpers/products.js';

let admin;
let png;

function preview(files) {
  let req = api()
    .post('/api/admin/products/photos/preview')
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN());
  for (const [name, buffer] of files) req = req.attach('files', buffer, name);
  return req;
}

function commit(importToken, overwriteExisting = false) {
  return api()
    .post('/api/admin/products/photos/commit')
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN())
    .send({ importToken, overwriteExisting });
}

const uploadNames = async () => readdir(getEnv().UPLOAD_DIR).catch(() => []);
const fileName = (url) => url.split('/').pop();

beforeAll(async () => {
  admin = await ensureAdmin('admin-photo@survei.test');
  png = await pngBuffer();
});
beforeEach(async () => {
  resetLimits();
  resetImportTokenStoreForTest();
  await deleteProductsByPrefix('PH');
});
afterAll(() => deleteProductsByPrefix('PH'));

describe('Util foto massal', () => {
  it('nama file -> kode (huruf kecil, trim, ekstensi terakhir)', () => {
    expect(normalizeKodeFromFilename('PRD-001.jpg')).toBe('prd-001');
    expect(normalizeKodeFromFilename('  prd-001.PNG  ')).toBe('prd-001');
    expect(normalizeKodeFromFilename('PRD.ABC.jpeg')).toBe('prd.abc');
  });

  it('folder sementara lebih tua dari TTL dibersihkan', async () => {
    const dir = tempDirForToken('a'.repeat(48));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'dummy.jpg'), 'x');
    const old = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await utimes(dir, old, old);
    expect(await cleanupStaleTempDirs(60 * 60 * 1000)).toBeGreaterThanOrEqual(1);
    await expect(stat(dir)).rejects.toBeTruthy();
  });
});

describe('Impor foto massal', () => {
  it('pratinjau matched/no_product/invalid; commit tanpa timpa melewati produk berfoto', async () => {
    await insertProduct('PH001');
    await insertProduct('PH002', { foto_url: '/uploads/0123456789abcdef.jpg' });
    const big = Buffer.alloc(2 * 1024 * 1024 + 1);

    const prev = await preview([
      ['PH001.png', png],
      ['ph002.PNG', png],
      ['TIDAKADA.png', png],
      ['BAD.png', Buffer.from('bukan gambar')],
      ['PH001-besar.jpg', big],
    ]);
    expect(prev.status).toBe(200);
    expect(prev.body.summary).toEqual({
      total: 5,
      matched: 2,
      noProduct: 1,
      invalid: 2,
      alreadyHasPhoto: 1,
    });
    const byName = Object.fromEntries(prev.body.items.map((i) => [i.originalName, i]));
    expect(byName['PH001-besar.jpg']).toMatchObject({
      status: 'invalid',
      reason: 'Ukuran file melebihi 2 MB.',
    });
    expect(byName['TIDAKADA.png']).toMatchObject({
      status: 'no_product',
      reason: 'Tidak ada produk dengan kode "tidakada".',
      hasPreview: true,
    });

    const file = await api()
      .get('/api/admin/products/photos/file')
      .query({ token: prev.body.importToken, name: byName['PH001.png'].tempFileName })
      .set('Cookie', admin.cookie);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toBe('image/webp');
    const traversal = await api()
      .get('/api/admin/products/photos/file')
      .query({ token: prev.body.importToken, name: '../../.env' })
      .set('Cookie', admin.cookie);
    expect(traversal.status).toBe(400);
    expect(traversal.body.error.code).toBe('INVALID_FILE');

    const res = await commit(prev.body.importToken, false);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, savedCount: 1, skippedExisting: 1, overwrittenCount: 0 });
    const p1 = await findProductByKode('PH001');
    expect(p1.foto_url).toMatch(/^\/uploads\/[a-f0-9]{32}\.webp$/);
    expect((await findProductByKode('PH002')).foto_url).toBe('/uploads/0123456789abcdef.jpg');
    expect(await uploadNames()).toContain(fileName(p1.foto_url));

    await expect(stat(tempDirForToken(prev.body.importToken))).rejects.toBeTruthy();
    expect((await commit(prev.body.importToken)).body.error.code).toBe('INVALID_TOKEN');
  });

  it('timpa foto lama: file lama dihapus setelah commit (+ audit)', async () => {
    await insertProduct('PH010');
    const first = await preview([['PH010.png', png]]);
    await commit(first.body.importToken);
    const oldUrl = (await findProductByKode('PH010')).foto_url;

    const second = await preview([['PH010.png', png]]);
    const res = await commit(second.body.importToken, true);
    expect(res.body).toEqual({ ok: true, savedCount: 1, skippedExisting: 0, overwrittenCount: 1 });
    const newUrl = (await findProductByKode('PH010')).foto_url;
    expect(newUrl).not.toBe(oldUrl);
    const names = await uploadNames();
    expect(names).not.toContain(fileName(oldUrl));
    expect(names).toContain(fileName(newUrl));

    const { rows } = await q(
      "SELECT detail FROM audit_logs WHERE action = 'ADMIN_IMPORT_PRODUCT_PHOTOS' ORDER BY id DESC LIMIT 1",
    );
    expect(rows[0].detail).toMatchObject({ savedCount: 1, overwrittenCount: 1 });
  });

  it('semua sudah berfoto & timpa mati -> savedCount 0 dengan pesan, file salinan dibuang', async () => {
    await insertProduct('PH020', { foto_url: '/uploads/abcdefabcdef0000.jpg' });
    const before = await uploadNames();
    const prev = await preview([['PH020.png', png]]);
    const res = await commit(prev.body.importToken);
    expect(res.body).toMatchObject({ ok: true, savedCount: 0, skippedExisting: 1 });
    expect(res.body.message).toMatch(/opsi timpa mati/);
    expect((await uploadNames()).sort()).toEqual(before.sort());
  });

  it('tidak ada foto cocok -> NO_MATCHED_FILES', async () => {
    const prev = await preview([['TIDAKADA.png', png]]);
    const res = await commit(prev.body.importToken);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NO_MATCHED_FILES');
  });

  it('lebih dari 100 file -> TOO_MANY_FILES; tanpa file -> VALIDATION_ERROR', async () => {
    const files = Array.from({ length: 101 }, (_, i) => [`PH${i}.png`, Buffer.from('x')]);
    const many = await preview(files);
    expect(many.status).toBe(400);
    expect(many.body.error).toEqual({
      code: 'TOO_MANY_FILES',
      message: 'Maksimal 100 file per unggahan.',
    });

    const none = await api()
      .post('/api/admin/products/photos/preview')
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .field('x', 'y');
    expect(none.status).toBe(400);
    expect(none.body.error.message).toBe('Pilih minimal 1 file foto (field: files).');
  });

  it('berkas pratinjau dengan token tidak dikenal -> 404', async () => {
    const res = await api()
      .get('/api/admin/products/photos/file')
      .query({ token: 'abc', name: 'abc.png' })
      .set('Cookie', admin.cookie);
    expect(res.status).toBe(404);
  });
});

describe('Foto yang masih dipakai katalog responden', () => {
  async function productShownToRespondent(kode) {
    const { id } = await insertProduct(kode);
    const first = await api()
      .post(`/api/admin/products/${id}/photo`)
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .attach('file', png, 'a.png');
    expect(first.status).toBe(200);
    const { fotoUrl } = first.body;
    const respondent = await insertRespondent();
    await q(
      `INSERT INTO product_displays (respondent_id, product_id, position, snapshot)
       VALUES ($1, $2, 0, $3::jsonb)`,
      [respondent.id, id, JSON.stringify({ fotoUrl })],
    );
    return { id, fotoUrl };
  }

  it('ganti foto satuan tidak menghapus file yang ada di snapshot', async () => {
    const { id, fotoUrl } = await productShownToRespondent('PHSNAP1');
    const second = await api()
      .post(`/api/admin/products/${id}/photo`)
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .attach('file', png, 'b.png');
    expect(second.status).toBe(200);
    expect(await uploadNames()).toContain(fileName(fotoUrl));
  });

  it('impor massal dengan timpa tidak menghapus file yang ada di snapshot', async () => {
    const { fotoUrl } = await productShownToRespondent('PHSNAP2');
    const prev = await preview([['PHSNAP2.png', png]]);
    expect((await commit(prev.body.importToken, true)).body.overwrittenCount).toBe(1);
    expect(await uploadNames()).toContain(fileName(fotoUrl));
  });

  it('file yang tidak dipakai siapa pun tetap dibersihkan', async () => {
    const { id, fotoUrl } = await productShownToRespondent('PHSNAP3');
    await q('DELETE FROM product_displays WHERE product_id = $1', [id]);
    await api()
      .post(`/api/admin/products/${id}/photo`)
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .attach('file', png, 'c.png');
    expect(await uploadNames()).not.toContain(fileName(fotoUrl));
  });
});
