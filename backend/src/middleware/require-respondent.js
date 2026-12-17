import { nextRouteForStatus } from '@survei/shared/constants.js';

import { sendError } from '../lib/api-error.js';
import { RESPONDENT_COOKIE_NAME, respondentCookieOptions } from '../lib/respondent-session.js';
import { findBySessionToken, touchSession } from '../services/respondent.service.js';

const NO_SESSION_MESSAGE = 'Sesi tidak ditemukan. Silakan mulai dari awal.';

/**
 * Guard responden: 401 tanpa sesi `rid` yang valid; 403 FORBIDDEN_STAGE bila status
 * tidak termasuk `allowed` (kosong = semua status). Responden tersedia di `req.respondent`.
 */
export function requireRespondent(
  allowed = [],
  { stageMessage = 'Tahap ini tidak tersedia untuk status Anda saat ini.' } = {},
) {
  return async (req, res, next) => {
    const token = req.cookies?.[RESPONDENT_COOKIE_NAME];
    const respondent = await findBySessionToken(token);
    if (!respondent) return sendError(res, 401, 'UNAUTHORIZED', NO_SESSION_MESSAGE);
    touchSession(respondent);
    res.cookie(RESPONDENT_COOKIE_NAME, token, respondentCookieOptions());
    if (allowed.length > 0 && !allowed.includes(respondent.status)) {
      return sendError(res, 403, 'FORBIDDEN_STAGE', stageMessage, {
        status: respondent.status,
        nextRoute: nextRouteForStatus(respondent.status),
      });
    }
    req.respondent = respondent;
    return next();
  };
}
