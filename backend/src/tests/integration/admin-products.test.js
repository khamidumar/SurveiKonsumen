import { readdir, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { getEnv } from '../../config/env.js';
import { api, ensureAdmin, ORIGIN, resetLimits } from '../helpers/app.js';
import { q } from '../helpers/db.js';
import {
  deleteProductsByPrefix,
  findProductByKode,
  insertProduct,
  pngBuffer,
} from '../helpers/products.js';

let admin;
const send = (method, path, body) =>
  api()[method](path).set('Cookie', admin.cookie).set('Origin', ORIGIN()).send(body);
const get = (path) => api().get(path).set('Cookie', admin.cookie);

const BODY = {
  grup: 'G1',
  nama: 'Produk Test 1',
  kategori: 'Fashion',
  hargaNormal: 100000,
  hargaDiskon: 80000,
  rating: 4.8,
  jumlahTerjual: 15,
  kriteria: 'DISKON_BESAR',
  isActive: true,
};

async function lastAudit(action) {
  const { rows } = await q(
    'SELECT actor, detail FROM audit_logs WHERE action = $1 ORDER BY id DESC LIMIT 1',
    [action],
  );
  return rows[0];
}

function uploadPhoto(id, buffer, filename = 'foto.png') {
  return api()
    .post(`/api/admin/products/${id}/photo`)
    .set('Cookie', admin.cookie)
    .set('Origin', ORIGIN())
    .attach('file', buffer, filename);
}

beforeAll(async () => {
  admin = await ensureAdmin('admin-products@survei.test');
});
beforeEach(async () => {
  resetLimits();
  await deleteProductsByPrefix('TP');
});
afterAll(() => deleteProductsByPrefix('TP'));

describe('Admin produk CRUD', () => {
  it('buat, daftar, validasi diskon, ubah, soft delete (+ audit)', async () => {
    const bad = await send('post', '/api/admin/products', {
      ...BODY,
      kode: 'TP01',
      hargaDiskon: 120000,
    });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');

    const c1 = await send('post', '/api/admin/products', { ...BODY, kode: 'TP01' });
    expect(c1.status).toBe(201);
    expect(c1.body.product).toMatchObject({ kode: 'TP01', discountPercent: 20, rating: 4.8 });
    const id = c1.body.product.id;
    expect((await lastAudit('ADMIN_CREATE_PRODUCT')).detail).toEqual({
      productId: id,
      kode: 'TP01',
    });

    const dup = await send('post', '/api/admin/products', { ...BODY, kode: 'TP01' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.message).toBe('Kode produk "TP01" sudah digunakan.');

    const list = await get('/api/admin/products?q=TP01');
    expect(list.status).toBe(200);
    expect(list.body.products).toHaveLength(1);
    expect(list.body.summary.totalActive).toBeGreaterThan(0);
    // Pilihan filter berasal dari seluruh produk, bukan hanya halaman/hasil filter ini.
    expect(list.body.filterOptions.kategori).toContain(BODY.kategori);
    expect(list.body.filterOptions.grup).toContain(BODY.grup);

    const up = await send('put', `/api/admin/products/${id}`, {
      ...BODY,
      nama: 'Produk Test 1 Diubah',
      hargaNormal: 90000,
      hargaDiskon: null,
      kriteria: 'HARGA_NORMAL',
    });
    expect(up.status).toBe(200);
    expect(up.body.product).toMatchObject({ nama: 'Produk Test 1 Diubah', discountPercent: null });

    const del = await send('delete', `/api/admin/products/${id}`);
    expect(del.status).toBe(200);
    const row = await findProductByKode('TP01');
    expect(row.deleted_at).not.toBeNull();
    expect(row.is_active).toBe(false);
    expect((await get(`/api/admin/products/${id}`)).status).toBe(404);
    expect((await get('/api/admin/products?q=TP01')).body.products).toHaveLength(0);
    expect(
      (await get('/api/admin/products?q=TP01&includeDeleted=true')).body.products,
    ).toHaveLength(1);
  });

  it('ongkir: default 0 (gratis ongkir), bisa diubah, nilai tidak sah ditolak', async () => {
    const c = await send('post', '/api/admin/products', { ...BODY, kode: 'TPONG1' });
    expect(c.status).toBe(201);
    expect(c.body.product.ongkir).toBe(0);
    const id = c.body.product.id;

    const up = await send('put', `/api/admin/products/${id}`, { ...BODY, ongkir: 15000 });
    expect(up.status).toBe(200);
    expect(up.body.product.ongkir).toBe(15000);
    expect((await findProductByKode('TPONG1')).ongkir).toBe(15000);

    for (const ongkir of [-1, 1500.5, '15000']) {
      const bad = await send('put', `/api/admin/products/${id}`, { ...BODY, ongkir });
      expect(bad.status).toBe(400);
    }
    await q("DELETE FROM products WHERE kode = 'TPONG1'");
  });

  it('filter kriteria/aktif dan paginasi; genderTag lama diabaikan', async () => {
    await insertProduct('TPF1', { kriteria: 'HARGA_MURAH' });
    await insertProduct('TPF2', { kriteria: 'HARGA_MURAH' });
    await insertProduct('TPF3', { kriteria: 'TERLARIS', is_active: false });

    const legacy = await get('/api/admin/products?q=TPF&genderTag=PRIA');
    expect(legacy.body.products).toHaveLength(3);
    const murah = await get('/api/admin/products?q=TPF&kriteria=harga_murah');
    expect(murah.body.products).toHaveLength(2);
    const aktif = await get('/api/admin/products?q=TPF&isActive=false');
    expect(aktif.body.products.map((p) => p.kode)).toEqual(['TPF3']);

    const page = await get('/api/admin/products?q=TPF&page=2&pageSize=2');
    expect(page.body.pagination).toEqual({ page: 2, pageSize: 2, total: 3, totalPages: 2 });
    expect(page.body.products).toHaveLength(1);
  });

  it('pencarian berisi SQL/wildcard diperlakukan sebagai teks biasa', async () => {
    await insertProduct('TPS1');
    const inj = await get(`/api/admin/products?q=${encodeURIComponent("' OR 1=1 --")}`);
    expect(inj.status).toBe(200);
    expect(inj.body.products).toHaveLength(0);
    const wildcard = await get('/api/admin/products?q=%25');
    expect(wildcard.status).toBe(200);
    expect(wildcard.body.products).toHaveLength(0);
  });

  it('ID bukan UUID atau tidak ada -> 404', async () => {
    expect((await get('/api/admin/products/bukan-uuid')).status).toBe(404);
    const res = await send('put', '/api/admin/products/00000000-0000-4000-8000-000000000000', BODY);
    expect(res.status).toBe(404);
  });

  it('fotoUrl: https & path lokal diterima, http ditolak', async () => {
    const http = await send('post', '/api/admin/products', {
      ...BODY,
      kode: 'TPU1',
      fotoUrl: 'http://contoh.test/a.jpg',
    });
    expect(http.status).toBe(400);
    const local = await send('post', '/api/admin/products', {
      ...BODY,
      kode: 'TPU2',
      fotoUrl: '/placeholder-product.svg',
    });
    expect(local.status).toBe(201);
  });
});

describe('Upload foto produk', () => {
  it('menyimpan dengan nama acak, menyajikan di /uploads, mengganti file lama', async () => {
    const { id } = await insertProduct('TPP1');
    const first = await uploadPhoto(
      id,
      await pngBuffer({ width: 1600, height: 800 }),
      'nama-asli.png',
    );
    expect(first.status).toBe(200);
    expect(first.body.fotoUrl).toMatch(/^\/uploads\/[a-f0-9]{32}\.webp$/);
    expect(first.body.fotoUrl).not.toContain('nama-asli');

    const served = await api().get(first.body.fotoUrl);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/webp');

    const second = await uploadPhoto(id, await pngBuffer());
    expect(second.status).toBe(200);
    const files = await readdir(getEnv().UPLOAD_DIR);
    expect(files).not.toContain(first.body.fotoUrl.split('/').pop());
    expect(files).toContain(second.body.fotoUrl.split('/').pop());
    expect((await findProductByKode('TPP1')).foto_url).toBe(second.body.fotoUrl);
    expect((await lastAudit('ADMIN_UPLOAD_PRODUCT_PHOTO')).detail.productId).toBe(id);
  });

  it('gambar besar dinormalisasi ke sisi terpanjang 1200 px', async () => {
    const { id } = await insertProduct('TPP2');
    const res = await uploadPhoto(id, await pngBuffer({ width: 2400, height: 600 }));
    const sharp = (await import('sharp')).default;
    const filePath = `${getEnv().UPLOAD_DIR}/${res.body.fotoUrl.split('/').pop()}`;
    const meta = await sharp(filePath).metadata();
    expect(meta.width).toBe(1200);
    expect(meta.format).toBe('webp');
    expect((await stat(filePath)).size).toBeGreaterThan(0);
  });

  it('menolak file bukan gambar (magic bytes) meski berekstensi .jpg', async () => {
    const { id } = await insertProduct('TPP3');
    const res = await uploadPhoto(id, Buffer.from('bukan gambar sama sekali'), 'foto.jpg');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/magic bytes/);
  });

  it('menolak file di atas 2 MB (413)', async () => {
    const { id } = await insertProduct('TPP4');
    const big = Buffer.alloc(2 * 1024 * 1024 + 1);
    big[0] = 0xff;
    big[1] = 0xd8;
    big[2] = 0xff;
    const res = await uploadPhoto(id, big, 'besar.jpg');
    expect(res.status).toBe(413);
    expect(res.body.error.message).toBe('Ukuran file melebihi 2 MB.');
  });

  it('produk tidak ada -> 404; tanpa file -> 400', async () => {
    const missing = await uploadPhoto('00000000-0000-4000-8000-000000000000', await pngBuffer());
    expect(missing.status).toBe(404);
    const { id } = await insertProduct('TPP5');
    const noFile = await api()
      .post(`/api/admin/products/${id}/photo`)
      .set('Cookie', admin.cookie)
      .set('Origin', ORIGIN())
      .field('x', 'y');
    expect(noFile.status).toBe(400);
  });

  it('/uploads hanya menyajikan nama file acak yang aman', async () => {
    expect((await api().get('/uploads/../.env')).status).toBe(404);
    expect((await api().get('/uploads/.tmp-import')).status).toBe(404);
    expect((await api().get('/uploads/abcdef12.svg')).status).toBe(404);
  });

  it('/uploads: nama sah tetapi file tidak ada = 404, bukan 500', async () => {
    const res = await api().get('/uploads/0123456789abcdef0123456789abcdef.jpg');
    expect(res.status).toBe(404);
  });

  it('/uploads di-cache permanen (immutable): nama file acak tidak pernah ditimpa', async () => {
    const { id } = await insertProduct('TPP6');
    const res = await uploadPhoto(id, await pngBuffer());
    const served = await api().get(res.body.fotoUrl);
    expect(served.status).toBe(200);
    expect(served.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  });
});

describe('/uploads: varian WebP untuk file lama', () => {
  const name = 'feedface0123456789abcdef01234567';
  const file = (ext) => path.join(getEnv().UPLOAD_DIR, `${name}.${ext}`);
  const webpBytes = Buffer.from('RIFF0000WEBPvarian');
  let png;

  beforeEach(async () => {
    png = await pngBuffer();
    await writeFile(file('png'), png);
    await writeFile(file('webp'), webpBytes);
  });

  it('klien yang menerima WebP mendapat varian WebP di URL yang sama', async () => {
    const res = await api().get(`/uploads/${name}.png`).set('Accept', 'image/webp,image/*');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/webp');
    expect(res.headers.vary).toMatch(/Accept/);
    expect(res.headers['content-length']).toBe(String(webpBytes.length));
  });

  it('klien tanpa dukungan WebP mendapat file asli', async () => {
    const res = await api().get(`/uploads/${name}.png`).set('Accept', 'image/png');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers.vary).toMatch(/Accept/);
  });

  it('tanpa varian, file asli tetap disajikan', async () => {
    await unlink(file('webp'));
    const res = await api().get(`/uploads/${name}.png`).set('Accept', 'image/webp');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
  });

  it('mengganti foto lama ikut menghapus varian WebP-nya', async () => {
    const { id } = await insertProduct('TPP7', { foto_url: `/uploads/${name}.png` });
    expect((await uploadPhoto(id, await pngBuffer())).status).toBe(200);
    const files = await readdir(getEnv().UPLOAD_DIR);
    expect(files).not.toContain(`${name}.png`);
    expect(files).not.toContain(`${name}.webp`);
  });
});

describe('Edit produk dari form yang basi', () => {
  it('menolak path foto lama yang filenya sudah dihapus; foto terbaru tetap terpakai', async () => {
    const { id } = await insertProduct('TPP9');
    const first = await uploadPhoto(id, await pngBuffer());
    const second = await uploadPhoto(id, await pngBuffer());

    const stale = await send('put', `/api/admin/products/${id}`, {
      ...BODY,
      fotoUrl: first.body.fotoUrl,
    });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('CONFLICT');
    expect((await findProductByKode('TPP9')).foto_url).toBe(second.body.fotoUrl);

    const fresh = await send('put', `/api/admin/products/${id}`, {
      ...BODY,
      fotoUrl: second.body.fotoUrl,
    });
    expect(fresh.status).toBe(200);
  });
});
