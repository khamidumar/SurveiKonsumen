import * as service from '../../services/admin-users.service.js';

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json({ admins: await service.listAdmins(req.admin) });
}

export async function create(req, res) {
  res.status(201).json(await service.createAdmin(req.admin, req.valid.body));
}

export async function updateStatus(req, res) {
  await service.setAdminStatus(req.admin, req.valid.params.id, req.valid.body.isActive);
  res.json({ ok: true });
}

export async function setPassword(req, res) {
  await service.setTempPassword(req.admin, req.valid.params.id, req.valid.body.password);
  res.json({ ok: true });
}
