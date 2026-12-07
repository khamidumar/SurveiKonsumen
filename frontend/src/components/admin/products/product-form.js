import { PRODUCT_CRITERIA_VALUES } from '@survei/shared/constants.js';

export const KRITERIA = PRODUCT_CRITERIA_VALUES;
export const GENDER_TAGS = ['PRIA', 'WANITA', 'UNISEX'];

export function emptyProductForm() {
  return {
    kode: '',
    grup: '',
    nama: '',
    kategori: '',
    genderTag: 'UNISEX',
    hargaNormal: '',
    hargaDiskon: '',
    rating: '4.5',
    jumlahTerjual: '0',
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
    genderTag: p.genderTag,
    hargaNormal: String(p.hargaNormal),
    hargaDiskon: p.hargaDiskon?.toString() ?? '',
    rating: String(p.rating),
    jumlahTerjual: String(p.jumlahTerjual),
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
    genderTag: form.genderTag,
    hargaNormal: Number(form.hargaNormal),
    hargaDiskon: text(form.hargaDiskon) ? Number(form.hargaDiskon) : null,
    rating: Number(form.rating),
    jumlahTerjual: Number(form.jumlahTerjual),
    kriteria: form.kriteria,
    fotoUrl: text(form.fotoUrl) || null,
    deskripsi: text(form.deskripsi) || null,
    isActive: form.isActive,
  };
}

export function emptyProductFilters() {
  return { q: '', kategori: '', grup: '', genderTag: '', kriteria: '', isActive: '' };
}

/** Filter form → query API (nilai kosong diabaikan oleh `qs`). */
export function productQuery(filters, page) {
  return { ...filters, q: filters.q.trim(), page, pageSize: 20 };
}
