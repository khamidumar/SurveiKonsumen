import { PRODUCT_CRITERIA_VALUES } from '@survei/shared/constants.js';

export const KRITERIA = PRODUCT_CRITERIA_VALUES;

export function emptyProductForm() {
  return {
    kode: '',
    grup: '',
    nama: '',
    kategori: '',
    hargaNormal: '',
    hargaDiskon: '',
    rating: '4.5',
    jumlahTerjual: '0',
    gratisOngkir: true,
    ongkir: '',
    kriteria: 'HARGA_NORMAL',
    fotoUrl: '',
    deskripsi: '',
    isActive: true,
  };
}

export function formFromProduct(p) {
  return {
    kode: p.kode,
    grup: p.grup,
    nama: p.nama,
    kategori: p.kategori,
    hargaNormal: String(p.hargaNormal),
    hargaDiskon: p.hargaDiskon?.toString() ?? '',
    rating: String(p.rating),
    jumlahTerjual: String(p.jumlahTerjual),
    gratisOngkir: !p.ongkir,
    ongkir: p.ongkir ? String(p.ongkir) : '',
    kriteria: p.kriteria,
    fotoUrl: p.fotoUrl ?? '',
    deskripsi: p.deskripsi ?? '',
    isActive: p.isActive,
  };
}

const text = (v) => String(v ?? '').trim();

/** Payload API (sama dengan form lama: kode hanya saat membuat, kosong → null). */
export function productPayload(form, { editing }) {
  return {
    ...(editing ? {} : { kode: text(form.kode) }),
    grup: text(form.grup),
    nama: text(form.nama),
    kategori: text(form.kategori),
    hargaNormal: Number(form.hargaNormal),
    hargaDiskon: text(form.hargaDiskon) ? Number(form.hargaDiskon) : null,
    rating: Number(form.rating),
    jumlahTerjual: Number(form.jumlahTerjual),
    // Gratis ongkir = 0; selain itu nominal yang diisi (dicek productFormError & server).
    ongkir: form.gratisOngkir ? 0 : Number(text(form.ongkir)),
    kriteria: form.kriteria,
    fotoUrl: text(form.fotoUrl) || null,
    deskripsi: text(form.deskripsi) || null,
    isActive: form.isActive,
  };
}

/** Pesan untuk isian yang tidak bisa dibaca server dengan jelas; null bila aman dikirim. */
export function productFormError(form) {
  if (!form.gratisOngkir) {
    const ongkir = text(form.ongkir);
    if (!/^\d+$/.test(ongkir) || Number(ongkir) <= 0) {
      return 'Isi ongkir lebih dari Rp 0, atau aktifkan Gratis ongkir.';
    }
  }
  return null;
}

export function emptyProductFilters() {
  return { q: '', kategori: '', grup: '', kriteria: '', isActive: '' };
}

/** Filter form → query API (nilai kosong diabaikan oleh `qs`). */
export function productQuery(filters, page) {
  return { ...filters, q: filters.q.trim(), page, pageSize: 20 };
}
