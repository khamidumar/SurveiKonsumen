import { getPool } from '../db/pool.js';
import { dashboardStats } from '../repositories/respondent.repo.js';
import { getSettings } from '../repositories/setting.repo.js';

export async function getDashboardStats() {
  const db = getPool();
  const [stats, settings] = await Promise.all([dashboardStats(db), getSettings(db)]);
  return {
    respondents: {
      total: stats.total,
      byStatus: stats.byStatus,
      completed: stats.completed,
      dupFlag: stats.dupFlag,
      attentionCheckFailed: stats.attentionFailed,
    },
    averageDurationSeconds: stats.avgDurationSeconds ?? null,
    surveyOpen: settings?.surveyOpen ?? true,
  };
}
