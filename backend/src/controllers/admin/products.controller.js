import * as service from '../../services/product.service.js';

export async function list(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await service.listProducts(req.query));
}

export async function get(req, res) {
  res.json(await service.getProduct(req.params.id));
}

export async function create(req, res) {
  res.status(201).json(await service.createProduct(req.admin, req.valid.body));
}

export async function update(req, res) {
  res.json(await service.updateProduct(req.admin, req.params.id, req.valid.body));
}

export async function remove(req, res) {
  res.json(await service.deleteProduct(req.admin, req.params.id));
}

/** Cek produk sebelum membaca body multipart (404 tanpa menampung file). */
export async function ensureProduct(req, res, next) {
  await service.assertProductExists(req.params.id);
  next();
}

export async function uploadPhoto(req, res) {
  res.json(await service.uploadPhoto(req.admin, req.params.id, req.file.buffer));
}
