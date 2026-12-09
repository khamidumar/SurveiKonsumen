import nodemailer from 'nodemailer';

import { getEnv } from '../config/env.js';

let transport = null;
let testOutbox = null;

/** Hanya untuk tes: tampung email di array alih-alih mengirim (null = kembali normal). */
export function setMailerForTesting(outbox) {
  testOutbox = outbox;
}

/** true bila SMTP diatur sehingga email benar-benar bisa dikirim. */
export function isMailConfigured() {
  return Boolean(getEnv().SMTP_HOST);
}

function getTransport(env) {
  transport ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transport;
}

/**
 * Kirim satu email. Mengembalikan `{ delivered }`: false bila SMTP belum diatur.
 * Di NODE_ENV=test tidak pernah mengirim keluar walau .env berisi SMTP.
 */
export async function sendMail({ to, subject, text, html }) {
  if (testOutbox) {
    testOutbox.push({ to, subject, text, html });
    return { delivered: true };
  }
  const env = getEnv();
  if (!env.SMTP_HOST || env.NODE_ENV === 'test') return { delivered: false };
  await getTransport(env).sendMail({
    from: env.MAIL_FROM ?? env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
  return { delivered: true };
}
