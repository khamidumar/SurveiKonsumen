import * as profileService from '../../services/profile.service.js';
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
  res.json(await statsService.getDashboardStats(req.valid.query));
}

export async function getShoppingStats(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await statsService.getShoppingStats());
}

export async function getProfileStats(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await profileService.getProfileStats(req.valid.query));
}
