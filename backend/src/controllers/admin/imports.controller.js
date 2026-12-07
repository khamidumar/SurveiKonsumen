import { productTemplateBuffer, questionTemplateBuffer } from '../../lib/excel/templates.js';
import * as photos from '../../services/product-photo-import.service.js';
import * as productImport from '../../services/product-import.service.js';
import * as questionImport from '../../services/question-import.service.js';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

async function sendTemplate(res, build, filename) {
  const buffer = Buffer.from(await build());
  res.set({
    'Content-Type': XLSX_MIME,
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  });
  res.send(buffer);
}

export function productTemplate(req, res) {
  return sendTemplate(res, productTemplateBuffer, 'template-produk.xlsx');
}

export function questionTemplate(req, res) {
  return sendTemplate(res, questionTemplateBuffer, 'template-soal.xlsx');
}

export async function previewProducts(req, res) {
  res.json(await productImport.previewProductImport(req.admin, req.file));
}

export async function commitProducts(req, res) {
  res.json(await productImport.commitProductImport(req.admin, req.valid.body));
}

export async function previewQuestions(req, res) {
  res.json(await questionImport.previewQuestionImport(req.admin, req.file));
}

export async function commitQuestions(req, res) {
  res.json(await questionImport.commitQuestionImport(req.admin, req.valid.body));
}

export async function previewPhotos(req, res) {
  res.json(await photos.previewPhotoImport(req.admin, req.files));
}

export async function commitPhotos(req, res) {
  res.json(await photos.commitPhotoImport(req.admin, req.valid.body));
}

export async function photoFile(req, res) {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  const name = typeof req.query.name === 'string' ? req.query.name : '';
  const { buffer, mime } = await photos.readPreviewFile(req.admin, token, name);
  res.set({ 'Content-Type': mime, 'Cache-Control': 'no-store' });
  res.send(buffer);
}
