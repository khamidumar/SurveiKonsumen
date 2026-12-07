import * as settingsService from '../../services/settings.service.js';
import * as statsService from '../../services/stats.service.js';

export async function getSettings(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await settingsService.getSettings());
}

export async function updateSettings(req, res) {
  res.json(await settingsService.updateSettings(req.admin, req.valid.body));
}

export async function getStats(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await statsService.getDashboardStats());
}
