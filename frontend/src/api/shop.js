import { http, REQUEST_TIMEOUT_MS as timeout } from './http.js';

export const getCatalog = () => http.get('/api/shop/catalog');
export const getCart = () => http.get('/api/shop/cart', { timeout });
export const setCartQty = (productId, qty) =>
  http.put(`/api/shop/cart/items/${encodeURIComponent(productId)}`, { qty }, { timeout });
export const checkout = () => http.post('/api/shop/checkout');
export const getReceipt = () => http.get('/api/shop/receipt');
