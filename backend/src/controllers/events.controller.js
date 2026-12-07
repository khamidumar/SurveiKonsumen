import { acceptClientEvents } from '../services/events.service.js';

export async function create(req, res) {
  res.json(await acceptClientEvents(req.respondent, req.valid.body.events));
}
