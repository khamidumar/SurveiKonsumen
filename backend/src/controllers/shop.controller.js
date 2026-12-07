import * as checkoutService from '../services/checkout.service.js';
import * as shop from '../services/shop.service.js';

export async function catalog(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await shop.getCatalog(req.respondent));
}

export async function cart(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await shop.getCart(req.respondent));
}

export async function setCartItem(req, res) {
  res.json(await shop.setCartItem(req.respondent, req.params.productId, req.valid.body.qty));
}

export async function checkout(req, res) {
  res.json(await checkoutService.checkout(req.respondent));
}

export async function receipt(req, res) {
  res.set('Cache-Control', 'no-store');
  res.json(await checkoutService.getReceipt(req.respondent));
}
