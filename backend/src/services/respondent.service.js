import crypto from 'node:crypto';

import { calculateAge } from '@survei/shared/age.js';
import { nextRouteForStatus } from '@survei/shared/constants.js';

import { getPool } from '../db/pool.js';
import { withTransaction } from '../db/transaction.js';
import { apiError } from '../lib/api-error.js';
import { hashDeviceId } from '../lib/device.js';
import {
  generateResumeCode,
  generateSessionToken,
  hashSessionToken,
  hashWithSalt,
  RESPONDENT_SESSION_MAX_AGE_SECONDS,
} from '../lib/respondent-session.js';
import * as answers from '../repositories/answer.repo.js';
import * as questions from '../repositories/question.repo.js';
import * as respondents from '../repositories/respondent.repo.js';
import * as settingsRepo from '../repositories/setting.repo.js';
import { recordBehaviorEvent } from './behavior.service.js';

function publicProfile(r) {
  return { id: r.id, nama: r.nama, usia: r.usia, status: r.status };
}

/** 403 SURVEY_CLOSED bila survei ditutup, kecuali sesi pratinjau admin. */
export async function assertRegistrationOpen({ isPreview }) {
  const setting = await settingsRepo.getSettings(getPool());
  if (!setting.surveyOpen && !isPreview) throw apiError('SURVEY_CLOSED');
  return setting;
}

/**
 * Registrasi (PRD §5.1): usia dihitung server (Asia/Jakarta), saldo awal dari setting,
 * dupFlag bila perangkat yang sama (cookie `sv_device`) sudah pernah mendaftar (hanya antar-responden
 * asli; PRD v1.8 §7), event STAGE_ENTER. Hash IP + UA tetap disimpan untuk audit, tidak untuk flag.
 */
export async function register({ input, ip, userAgent, deviceId, isPreview, saldoAwal }) {
  const usia = calculateAge(new Date(`${input.tanggalLahir}T00:00:00Z`));
  const ipHash = hashWithSalt(ip);
  const uaHash = hashWithSalt(userAgent);
  const deviceHash = hashDeviceId(deviceId);
  const sessionToken = generateSessionToken();

  const created = await withTransaction(async (client) => {
    const duplicates = isPreview ? 0 : await respondents.countDeviceDuplicates(client, deviceHash);
    const row = await respondents.insertRegistered(client, {
      nama: input.nama,
      tanggalLahir: input.tanggalLahir,
      usia,
      gender: input.gender,
      pendapatan: input.pendapatan,
      paylater: input.paylater,
      saldoAwal,
      resumeCode: generateResumeCode(),
      tokenHash: hashSessionToken(sessionToken),
      ipHash,
      uaHash,
      deviceHash,
      dupFlag: duplicates > 0,
      isPreview,
      // PRD §3: seed acak per responden (katalog & urutan soal reprodusibel per orang).
      seed: crypto.randomInt(1, 2 ** 31 - 1),
    });
    if (duplicates > 0) {
      await respondents.flagDeviceDuplicates(client, { deviceHash, exceptId: row.id });
    }
    await recordBehaviorEvent(client, row.id, {
      type: 'STAGE_ENTER',
      meta: { stage: 'SURVEYING' },
    });
    return row;
  });

  return {
    sessionToken,
    body: {
      respondent: publicProfile(created),
      nextRoute: '/survei',
    },
  };
}

/**
 * Pratinjau tahap Belanja: lompati survei (tanpa jawaban) dengan transisi yang sama seperti
 * submit survei. Hanya untuk responden pratinjau; responden asli tidak pernah dilompati.
 */
export async function skipSurveyForPreview(respondentId, saldoAwal) {
  await withTransaction(async (client) => {
    const state = await respondents.findSurveyState(client, respondentId);
    if (!state?.isPreview) throw new Error('skipSurveyForPreview hanya untuk responden pratinjau');
    const moved = await respondents.completeSurvey(client, respondentId, {
      saldoAwal,
      attentionPassed: null,
    });
    if (!moved) throw new Error('Responden pratinjau tidak berada di tahap survei');
    await recordBehaviorEvent(client, respondentId, {
      type: 'STAGE_COMPLETE',
      meta: { stage: 'SURVEYING', previewSkip: true },
    });
    await recordBehaviorEvent(client, respondentId, {
      type: 'STAGE_ENTER',
      meta: { stage: 'SHOPPING' },
    });
  });
}

/** Responden pemilik token (atau null). */
export async function findBySessionToken(token) {
  if (!token) return null;
  return respondents.findByTokenHash(
    getPool(),
    hashSessionToken(token),
    RESPONDENT_SESSION_MAX_AGE_SECONDS,
  );
}

/** Geser batas 12 jam. Best-effort: kegagalan mencatat tidak menggagalkan request. */
export function touchSession(respondent) {
  respondents.touchLastActive(getPool(), respondent.id).catch(() => {});
}

export async function getMe(respondent) {
  const db = getPool();
  const [totalQuestions, answeredCount] = await Promise.all([
    questions.countActive(db),
    answers.countByRespondent(db, respondent.id),
  ]);
  return {
    respondent: publicProfile(respondent),
    // Tambahan untuk SPA: penanda pratinjau admin.
    isPreview: respondent.isPreview,
    nextRoute: nextRouteForStatus(respondent.status),
    progress: { answeredCount, totalQuestions },
  };
}
