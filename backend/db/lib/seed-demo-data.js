import { createHash } from 'node:crypto';

/**
 * Data demo dev: 12 responden sintetis dengan keadaan beragam (selesai, drop-off, duplikat,
 * gagal atensi) dan teks berbahaya (`= + - @ tab CR` di awal nama/snapshot/meta) untuk
 * menguji ekspor. Responden demo dikenali dari kode lanjut `DEMO…` (huruf O tidak ada di
 * alfabet kode asli) dan akhiran nama `[DEMO]`.
 */
export const DEMO_SUFFIX = '[DEMO]';
export const DEMO_CODE_PREFIX = 'DEMO';
export const RESUME_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const SALDO = 500_000;

const C = (p, q) => ({ productIndex: p, qty: q });
export const DEMO_SPECS = [
  {
    key: 'Selesai Pria',
    gender: 'LAKI_LAKI',
    status: 'COMPLETED',
    answers: 10,
    displays: 5,
    cart: [C(0, 1), C(1, 2)],
    attention: true,
  },
  {
    key: 'Selesai Wanita',
    gender: 'PEREMPUAN',
    status: 'COMPLETED',
    answers: 10,
    displays: 5,
    cart: [C(2, 1)],
    attention: true,
  },
  {
    key: 'Selesai Duplikat',
    gender: 'LAKI_LAKI',
    status: 'COMPLETED',
    dup: true,
    answers: 10,
    displays: 4,
    cart: [C(3, 2)],
    attention: true,
    insufficient: 1,
  },
  {
    key: 'Selesai Gagal Atensi',
    gender: 'PEREMPUAN',
    status: 'COMPLETED',
    answers: 10,
    displays: 4,
    cart: [C(4, 1)],
    attention: false,
  },
  {
    key: 'Selesai Sama Dengan',
    gender: 'LAKI_LAKI',
    status: 'COMPLETED',
    token: '=',
    answers: 10,
    displays: 4,
    cart: [C(0, 1)],
    attention: true,
  },
  {
    key: 'Selesai Plus',
    gender: 'PEREMPUAN',
    status: 'COMPLETED',
    token: '+',
    answers: 10,
    displays: 3,
    cart: [C(1, 1)],
    attention: true,
  },
  {
    key: 'Belanja Dropoff',
    gender: 'PEREMPUAN',
    status: 'SHOPPING',
    answers: 10,
    displays: 5,
    cart: [C(2, 1), C(5, 3)],
    attention: true,
  },
  {
    key: 'Belanja Minus',
    gender: 'LAKI_LAKI',
    status: 'SHOPPING',
    token: '-',
    answers: 10,
    displays: 3,
    cart: [C(3, 1)],
    attention: true,
  },
  {
    key: 'Survei Dropoff',
    gender: 'PEREMPUAN',
    status: 'SURVEYING',
    answers: 4,
    displays: 0,
    cart: [],
  },
  {
    key: 'Survei At',
    gender: 'LAKI_LAKI',
    status: 'SURVEYING',
    token: '@',
    answers: 2,
    displays: 0,
    cart: [],
  },
  {
    key: 'Registrasi Tab',
    gender: 'PEREMPUAN',
    status: 'REGISTERED',
    token: '\t',
    answers: 0,
    displays: 0,
    cart: [],
  },
  {
    key: 'Belanja CR',
    gender: 'LAKI_LAKI',
    status: 'SHOPPING',
    token: '\r',
    answers: 10,
    displays: 2,
    cart: [C(6, 1)],
    attention: true,
  },
];

export const sha = (text) => createHash('sha256').update(text).digest('hex');
export const minutes = (date, n) => new Date(date.getTime() + n * 60_000);
export const demoName = (i, spec) =>
  `${spec.token ?? ''}Responden ${i + 1} ${spec.key} ${DEMO_SUFFIX}`;

export function timestampsFor(spec, i) {
  const startedAt = new Date(Date.UTC(2026, 10, 1 + i, 1, 0, 0));
  const t = {
    startedAt,
    surveyStartedAt: null,
    surveyDoneAt: null,
    shoppingStartAt: null,
    finishedAt: null,
  };
  if (spec.status === 'REGISTERED') return { ...t, lastActiveAt: startedAt };
  t.surveyStartedAt = minutes(startedAt, 2);
  if (spec.status === 'SURVEYING') return { ...t, lastActiveAt: t.surveyStartedAt };
  t.surveyDoneAt = minutes(t.surveyStartedAt, 5 + i);
  t.shoppingStartAt = minutes(t.surveyDoneAt, 1);
  if (spec.status === 'SHOPPING') return { ...t, lastActiveAt: t.shoppingStartAt };
  t.finishedAt = minutes(t.shoppingStartAt, 4 + i);
  return { ...t, lastActiveAt: t.finishedAt };
}

export function snapshotOf(p, token) {
  return {
    kode: p.kode,
    grup: token ? `${token}Grup ${p.grup}` : p.grup,
    nama: token ? `${token}Produk ${p.nama}` : p.nama,
    kategori: p.kategori,
    genderTag: p.gender_tag,
    hargaNormal: p.harga_normal,
    hargaDiskon: p.harga_diskon,
    rating: Number(p.rating),
    jumlahTerjual: p.jumlah_terjual,
    kriteria: p.kriteria,
    fotoUrl: p.foto_url,
    deskripsi: token ? `${token}Deskripsi demo` : p.deskripsi,
  };
}

export function buildEvents(spec, t, products, order) {
  const danger = spec.token ? { catatan: `${spec.token}HYPERLINK("http://contoh")` } : null;
  const shop = t.shoppingStartAt;
  const ev = [{ type: 'STAGE_ENTER', meta: { stage: 'SURVEYING' }, at: t.startedAt }];
  if (spec.status === 'REGISTERED') return ev;
  if (spec.answers > 0 && t.surveyDoneAt) {
    ev.push({ type: 'STAGE_COMPLETE', meta: danger ?? { stage: 'SURVEYING' }, at: t.surveyDoneAt });
  }
  if (spec.status === 'SURVEYING') return ev;
  ev.push({ type: 'STAGE_ENTER', meta: { stage: 'SHOPPING' }, at: shop });
  ev.push({ type: 'PRODUCT_VIEW_OPEN', productId: products[0].id, at: minutes(shop, 1) });
  ev.push({
    type: 'PRODUCT_VIEW_CLOSE',
    productId: products[0].id,
    durationMs: 15_000,
    meta: danger,
    at: minutes(shop, 1.25),
  });
  spec.cart.forEach((c, n) =>
    ev.push({
      type: 'CART_ADD',
      productId: products[c.productIndex].id,
      qty: c.qty,
      meta: danger,
      at: minutes(shop, 2 + n / 60),
    }),
  );
  for (let n = 0; n < (spec.insufficient ?? 0); n += 1) {
    ev.push({
      type: 'INSUFFICIENT_BALANCE',
      productId: products[7]?.id ?? products[0].id,
      qty: 1,
      at: minutes(shop, 3 + n / 60),
    });
  }
  if (order) {
    ev.push({ type: 'STAGE_COMPLETE', meta: { stage: 'SHOPPING' }, at: t.finishedAt });
    ev.push({
      type: 'CHECKOUT_SUCCESS',
      meta: danger ?? {
        orderId: order.id,
        totalBelanja: order.totalBelanja,
        jumlahItem: order.jumlahItem,
      },
      at: t.finishedAt,
    });
  }
  return ev;
}
