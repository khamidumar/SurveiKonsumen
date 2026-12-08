import { http } from '../http.js';

export const PRODUCT_TEMPLATE_URL = '/api/admin/products/import/template';
export const QUESTION_TEMPLATE_URL = '/api/admin/questions/import/template';

function fileForm(field, files) {
  const fd = new FormData();
  for (const file of files) fd.append(field, file);
  return fd;
}

export const previewProductImport = (file) =>
  http.post('/api/admin/products/import/preview', fileForm('file', [file]));
export const commitProductImport = (importToken, mode) =>
  http.post('/api/admin/products/import/commit', { importToken, mode });

export const previewQuestionImport = (file) =>
  http.post('/api/admin/questions/import/preview', fileForm('file', [file]));
export const commitQuestionImport = (importToken, mode) =>
  http.post('/api/admin/questions/import/commit', { importToken, mode });

export const previewPhotoImport = (files) =>
  http.post('/api/admin/products/photos/preview', fileForm('files', files));
export const commitPhotoImport = (importToken, overwriteExisting) =>
  http.post('/api/admin/products/photos/commit', { importToken, overwriteExisting });

export function photoPreviewUrl(token, name) {
  const sp = new URLSearchParams({ token, name });
  return `/api/admin/products/photos/file?${sp.toString()}`;
}

export const previewQuestionImageImport = (files) =>
  http.post('/api/admin/questions/images/preview', fileForm('files', files));
export const commitQuestionImageImport = (importToken, overwriteExisting) =>
  http.post('/api/admin/questions/images/commit', { importToken, overwriteExisting });

export function questionImagePreviewUrl(token, name) {
  const sp = new URLSearchParams({ token, name });
  return `/api/admin/questions/images/file?${sp.toString()}`;
}
