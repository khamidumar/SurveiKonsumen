import { z } from 'zod';

/** Body `PUT /api/shop/cart/items/:productId`. Qty 0 = hapus dari keranjang. */
export const cartQtySchema = z.strictObject({
  qty: z.number().int().min(0),
});
