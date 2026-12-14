import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Akar repo (folder yang berisi `backend/`, `frontend/`, `shared/`). */
export const REPO_ROOT = path.resolve(here, '../../..');
export const BACKEND_ROOT = path.resolve(here, '../..');
export const ENV_FILE = path.join(BACKEND_ROOT, '.env');
export const FRONTEND_DIST = path.join(REPO_ROOT, 'frontend', 'dist');
