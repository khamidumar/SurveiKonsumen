import { Router } from 'express';

import { cartQtySchema } from '@survei/shared/validators/shop.js';

import * as ctrl from '../controllers/shop.controller.js';
import { requireSameOrigin } from '../middleware/origin-check.js';
import { respondentWriteLimit } from '../middleware/rate-limit.js';
import { requireRespondent } from '../middleware/require-respondent.js';
import { validate } from '../middleware/validate.js';

const shopping = requireRespondent(['SHOPPING']);

export const shopRouter = Router();
shopRouter.get('/shop/catalog', shopping, ctrl.catalog);
shopRouter.get('/shop/cart', shopping, ctrl.cart);
shopRouter.put(
  '/shop/cart/items/:productId',
  shopping,
  requireSameOrigin(),
  respondentWriteLimit,
  validate({ body: cartQtySchema }, 'Qty tidak valid.'),
  ctrl.setCartItem,
);
// COMPLETED boleh memanggil ulang: checkout idempoten mengembalikan order yang sama.
shopRouter.post(
  '/shop/checkout',
  requireRespondent(['SHOPPING', 'COMPLETED']),
  requireSameOrigin(),
  respondentWriteLimit,
  ctrl.checkout,
);
shopRouter.get(
  '/shop/receipt',
  requireRespondent(['COMPLETED'], { stageMessage: 'Struk belum tersedia.' }),
  ctrl.receipt,
);
