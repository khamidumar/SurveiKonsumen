import { Router } from 'express';

import {
  dataListQuerySchema,
  dataSummaryQuerySchema,
  exportQuerySchema,
  summaryExportQuerySchema,
} from '@survei/shared/validators/admin-export.js';
import {
  deleteRespondentsSchema,
  purgeRespondentsSchema,
} from '@survei/shared/validators/admin-purge.js';
import { respondentFilterSchema } from '@survei/shared/validators/respondent-filter.js';

import * as ctrl from '../../controllers/admin/respondents.controller.js';
import { requireSameOrigin } from '../../middleware/origin-check.js';
import { rateLimit } from '../../middleware/rate-limit.js';
import { rejectInvalidJson } from '../../middleware/reject-invalid-json.js';
import { validate } from '../../middleware/validate.js';

export const adminRespondentsRouter = Router();

adminRespondentsRouter.get(
  '/respondents',
  validate({ query: respondentFilterSchema }, 'Filter responden tidak valid.'),
  ctrl.list,
);
adminRespondentsRouter.get('/respondents/:id', ctrl.detail);
const summaryLimit = rateLimit('adminExport', {
  keyFn: (req) => `admin-export:${req.admin.userId}`,
  message: 'Batas eksport (5/menit) tercapai. Coba lagi sebentar lagi.',
});
adminRespondentsRouter.get('/respondents/:id/export', summaryLimit, ctrl.exportRespondentSummary);
adminRespondentsRouter.get(
  '/export/respondents',
  validate({ query: dataListQuerySchema }, 'Filter data tidak valid.'),
  ctrl.listMatching,
);
adminRespondentsRouter.get(
  '/export/data-summary',
  summaryLimit,
  validate({ query: dataSummaryQuerySchema }, 'Filter data tidak valid.'),
  ctrl.exportDataSummary,
);
adminRespondentsRouter.get('/export/guide', summaryLimit, ctrl.exportGuide);
adminRespondentsRouter.get(
  '/export/summary',
  summaryLimit,
  validate({ query: summaryExportQuerySchema }, 'Parameter rangkuman tidak valid.'),
  ctrl.exportDashboardSummary,
);

// Satu kuota bersama untuk semua endpoint yang meminta ulang password admin.
const confirmPasswordLimit = rateLimit('adminConfirmPassword', {
  keyFn: (req) => `admin-confirm:${req.admin.userId}`,
  message: 'Terlalu banyak percobaan hapus data. Coba lagi dalam 15 menit.',
});

adminRespondentsRouter.post(
  '/respondents/delete',
  requireSameOrigin(),
  rejectInvalidJson,
  validate({ body: deleteRespondentsSchema }, 'Konfirmasi penghapusan tidak valid.'),
  confirmPasswordLimit,
  ctrl.deleteSelected,
);

adminRespondentsRouter.post(
  '/respondents/close-unfinished',
  requireSameOrigin(),
  ctrl.closeUnfinished,
);

adminRespondentsRouter.get(
  '/export',
  rateLimit('adminExport', {
    keyFn: (req) => `admin-export:${req.admin.userId}`,
    message: 'Batas eksport (5/menit) tercapai. Coba lagi sebentar lagi.',
  }),
  validate({ query: exportQuerySchema }, 'Parameter export tidak valid.'),
  ctrl.exportData,
);

adminRespondentsRouter.post(
  '/danger/purge-respondents',
  requireSameOrigin(),
  rejectInvalidJson,
  validate({ body: purgeRespondentsSchema }, 'Konfirmasi penghapusan tidak valid.'),
  confirmPasswordLimit,
  ctrl.purge,
);
