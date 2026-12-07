import { http, qs } from '../http.js';

export const listProducts = (params) => http.get(`/api/admin/products${qs(params)}`);
export const createProduct = (payload) => http.post('/api/admin/products', payload);
export const updateProduct = (id, payload) => http.put(`/api/admin/products/${id}`, payload);
export const deleteProduct = (id) => http.delete(`/api/admin/products/${id}`);

export function uploadProductPhoto(id, file) {
  const fd = new FormData();
  fd.append('file', file);
  return http.post(`/api/admin/products/${id}/photo`, fd);
}
