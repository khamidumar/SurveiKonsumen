import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Akar repo (folder yang berisi `.env`, `backend/`, `frontend/`). */
export const REPO_ROOT = path.resolve(here, '../../..');
export const BACKEND_ROOT = path.resolve(here, '../..');
export const FRONTEND_DIST = path.join(REPO_ROOT, 'frontend', 'dist');
