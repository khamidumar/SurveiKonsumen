import { z } from 'zod';

import { sendError } from '../lib/api-error.js';

/**
 * Validasi `body`/`query`/`params` dengan skema Zod. Hasil bersih disimpan di `req.valid`.
 * Gagal -> 400 VALIDATION_ERROR dengan `details` = fieldErrors (seperti aplikasi lama).
 * `message` boleh berupa fungsi `(zodError) => string`.
 */
export function validate(schemas, message = 'Input tidak valid.') {
  return (req, res, next) => {
    req.valid = req.valid ?? {};
    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;
      const source = part === 'body' ? (req.body ?? null) : { ...req[part] };
      const parsed = schema.safeParse(source);
      if (!parsed.success) {
        const details =
          part === 'body' && req.bodyError ? undefined : z.flattenError(parsed.error).fieldErrors;
        const msg =
          req.bodyError === 'too_large'
            ? 'Permintaan terlalu besar.'
            : typeof message === 'function'
              ? message(parsed.error)
              : message;
        return sendError(res, 400, 'VALIDATION_ERROR', msg, details);
      }
      req.valid[part] = parsed.data;
    }
    return next();
  };
}
