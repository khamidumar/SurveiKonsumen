import { CHOICE_LETTERS } from '@survei/shared/constants.js';
import { formatRespondentId } from '@survei/shared/format.js';
import { scoreRespondent, tendencyExtremes } from '@survei/shared/profile/score.js';
import { endOfWibDay, minutesBetween, startOfWibDay } from '@survei/shared/time.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { cartTotals, ongkirFromSnapshot, priceFromSnapshot } from '../lib/cart.js';
import * as repo from '../repositories/admin-respondent.repo.js';
import { answersByRespondent } from '../repositories/profile.repo.js';
import { closeUnfinished, countUnfinished } from '../repositories/respondent.repo.js';
import { verifyAdminPassword } from './admin-auth.service.js';
import { createAuditLog } from './audit.service.js';
import { buildRespondentProfile } from './profile.service.js';

const toSummary = ({ highest, lowest }) => ({ tertinggi: highest, terendah: lowest });

/** Daftar responden asli (tanpa pratinjau) dengan filter, sortir, dan pagination server. */
export async function listRespondents(filter) {
  const [{ total, items }, unfinishedCount] = await Promise.all([
    repo.listRespondents(getPool(), {
      ...filter,
      startedFrom: filter.dateFrom ? startOfWibDay(filter.dateFrom) : undefined,
      startedTo: filter.dateTo ? endOfWibDay(filter.dateTo) : undefined,
    }),
    countUnfinished(getPool()),
  ]);
  const answers = await answersByRespondent(
    getPool(),
    items.map((r) => r.id),
  );
  const extremes = (id) => tendencyExtremes(scoreRespondent(answers.get(id) ?? []));
  return {
    unfinishedCount,
    items: items.map((r) => ({
      id: r.id,
      idResponden: formatRespondentId(r.seq),
      nama: r.nama,
      usia: r.usia,
      status: r.status,
      answeredCount: r.answeredCount,
      totalQuestions: r.totalQuestions,
      startedAt: r.startedAt,
      surveyDoneAt: r.surveyDoneAt,
      finishedAt: r.finishedAt,
      durasiMenit: minutesBetween(r.startedAt, r.finishedAt),
      dupFlag: r.dupFlag,
      attentionPassed: r.attentionPassed,
      ...toSummary(extremes(r.id)),
      kriteriaDominan: r.kriteriaDominan,
    })),
    pagination: {
      page: filter.page,
      pageSize: filter.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / filter.pageSize)),
    },
  };
}

/** Harga dari snapshot; snapshot rusak → null (detail admin tetap tampil). */
/** Ongkir untuk tampilan admin: snapshot rusak ditampilkan 0 alih-alih menggagalkan halaman. */
function safeOngkir(snapshot) {
  try {
    return ongkirFromSnapshot(snapshot);
  } catch {
    return 0;
  }
}

function safePrice(snapshot) {
  try {
    return priceFromSnapshot(snapshot);
  } catch {
    return null;
  }
}

function catalogView(displays, events, order) {
  const viewed = new Set(
    events.filter((e) => e.type === 'PRODUCT_VIEW_OPEN' && e.productId).map((e) => e.productId),
  );
  const bought = new Set((order?.items ?? []).map((i) => i.productId));
  return displays.map((d) => {
    const s = d.snapshot ?? {};
    return {
      productId: d.productId,
      position: d.position,
      kode: String(s.kode ?? ''),
      grup: String(s.grup ?? ''),
      nama: String(s.nama ?? ''),
      kategori: String(s.kategori ?? ''),
      kriteria: String(s.kriteria ?? ''),
      hargaNormal: Number.isInteger(s.hargaNormal) ? s.hargaNormal : null,
      hargaDiskon: Number.isInteger(s.hargaDiskon) ? s.hargaDiskon : null,
      rating: typeof s.rating === 'number' ? s.rating : null,
      jumlahTerjual: Number.isInteger(s.jumlahTerjual) ? s.jumlahTerjual : null,
      ongkir: safeOngkir(s),
      dilihatDetail: viewed.has(d.productId),
      dibeli: bought.has(d.productId),
    };
  });
}

function cartView(cart, snapshots) {
  const items = cart.map((c) => {
    const s = snapshots.get(c.productId);
    const hargaSatuan = (s && safePrice(s)) ?? 0;
    return {
      productId: c.productId,
      kode: String(s?.kode ?? ''),
      nama: String(s?.nama ?? ''),
      hargaSatuan,
      qty: c.qty,
      subtotal: hargaSatuan * c.qty,
      ongkir: s ? safeOngkir(s) : 0,
      addSeq: c.addSeq,
      firstAddedAt: c.firstAddedAt,
    };
  });
  const { totalBarang, totalOngkir, totalBelanja, jumlahItem } = cartTotals(items);
  return { items, totalBarang, totalOngkir, total: totalBelanja, jumlahItem };
}

export async function getRespondentDetail(id) {
  const detail = await repo.findRespondentDetail(getPool(), id);
  if (!detail) throw apiError('NOT_FOUND', 'Responden tidak ditemukan.');
  const { respondent: r, answers, displays, cart, order, events } = detail;
  const snapshots = new Map(displays.map((d) => [d.productId, d.snapshot ?? {}]));
  return {
    respondent: {
      ...r,
      idResponden: formatRespondentId(r.seq),
      durations: {
        totalMinutes: minutesBetween(r.startedAt, r.finishedAt),
        surveyMinutes: minutesBetween(r.surveyStartedAt, r.surveyDoneAt),
        shoppingMinutes: minutesBetween(r.shoppingStartAt, r.finishedAt),
      },
    },
    answers: answers.map((a) => ({
      questionId: a.questionId,
      code: a.code,
      version: a.version,
      order: a.sortOrder,
      type: a.type,
      questionTextSnap: a.questionTextSnap,
      value: a.value,
      choiceLetter: a.type === 'CHOICE' ? (CHOICE_LETTERS[a.value - 1] ?? null) : null,
      choiceText: a.type === 'CHOICE' ? (a.options?.[a.value - 1] ?? null) : null,
      otherText: a.otherText,
      answeredAt: a.answeredAt,
    })),
    profile: buildRespondentProfile(
      answers.map((a) => ({ code: a.code, value: a.value, reversed: a.isReverseCoded })),
      order?.kriteriaDominan ?? null,
    ),
    catalog: catalogView(displays, events, order),
    cart: cartView(cart, snapshots),
    order,
    events: events.map((e) => ({
      ...e,
      id: String(e.id),
      productKode: e.productId ? String(snapshots.get(e.productId)?.kode ?? '') : null,
    })),
  };
}

/**
 * Zona bahaya: hapus semua responden + turunannya. Soal, produk, pengaturan, admin, dan
 * audit log tidak disentuh. Password admin wajib benar.
 */
export async function purgeAllRespondents(admin, password) {
  if (!(await verifyAdminPassword(admin, password))) {
    throw apiError('UNAUTHORIZED', 'Password admin salah.');
  }
  const deleted = await withTransaction((client) =>
    repo.purgeRespondents(client, { onlyPreview: false }),
  );
  await createAuditLog(admin.email, 'ADMIN_PURGE_RESPONDENTS', { confirmation: 'HAPUS', deleted });
  return { ok: true, deleted };
}

/**
 * Hapus responden terpilih (bukan pratinjau) beserta turunannya. Password admin wajib benar;
 * audit log mencatat ID responden saja, tanpa nama atau tanggal lahir.
 */
export async function deleteRespondents(admin, { ids, password }) {
  if (!(await verifyAdminPassword(admin, password))) {
    throw apiError('UNAUTHORIZED', 'Password admin salah.');
  }
  const deleted = await withTransaction((client) => repo.deleteRespondentsByIds(client, ids));
  await createAuditLog(admin.email, 'ADMIN_DELETE_RESPONDENTS', {
    confirmation: 'HAPUS',
    ids,
    deleted,
  });
  return { ok: true, deleted };
}

/** Anggap selesai semua responden yang belum selesai (FR-A-14). Status dan data tidak berubah. */
export async function closeUnfinishedRespondents(admin) {
  const closed = await closeUnfinished(getPool());
  await createAuditLog(admin.email, 'ADMIN_CLOSE_RESPONDENTS', { closed });
  return { closed };
}
